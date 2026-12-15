#import <AppKit/AppKit.h>

// A single menu bar item owns a single child process. No shell, login item or daemon.
@interface Studio : NSObject <NSApplicationDelegate>
@property(strong) NSStatusItem *icon;
@property(strong) NSMenuItem *address;
@property(strong) NSTask *server;
@property(strong) NSURL *home;
@property BOOL check;
@end

@implementation Studio
- (void)show:(id)sender {
    if (self.home && self.server.running) {
        [NSWorkspace.sharedWorkspace openURL:self.home];
    }
}

- (BOOL)applicationShouldHandleReopen:(NSApplication *)app hasVisibleWindows:(BOOL)visible {
    [self show:nil];
    return NO;
}

- (void)applicationWillTerminate:(NSNotification *)notification {
    NSTask *task = self.server;
    self.server = nil;
    if (task.running) [task terminate];
}

- (void)fail:(NSString *)message {
    if (self.check) {
        fprintf(stderr, "%s\n", message.UTF8String);
        if (self.server.running) [self.server terminate];
        exit(1);
    }
    NSAlert *alert = [NSAlert new];
    alert.messageText = @"写作台暂时无法打开";
    alert.informativeText = message;
    [NSApp activateIgnoringOtherApps:YES];
    [alert runModal];
    [NSApp terminate:nil];
}

- (void)checkEndpoint:(NSURL *)home forTask:(NSTask *)task {
    NSURL *script = [home URLByAppendingPathComponent:@"publish.js"];
    NSURLRequest *request = [NSURLRequest requestWithURL:script cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:5];
    [[NSURLSession.sharedSession dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        dispatch_async(dispatch_get_main_queue(), ^{
            if (self.server != task || !task.running) return;
            if (error || ![response.URL isEqual:script] || [(NSHTTPURLResponse *)response statusCode] != 200 ||
                !data.length || ![response.MIMEType containsString:@"javascript"]) {
                [self fail:@"找不到写作台的发布界面，请检查项目文件是否齐全。"];
                return;
            }
            self.home = home;
            self.address.title = home.absoluteString;
            if (self.check) {
                puts(home.absoluteString.UTF8String);
                [task terminate];
                [task waitUntilExit];
                exit(0);
            }
            [self show:nil];
        });
    }] resume];
}

- (void)start:(BOOL)fallback {
    NSString *root = [NSBundle.mainBundle objectForInfoDictionaryKey:@"StudioProject"];
    NSString *node = [NSBundle.mainBundle objectForInfoDictionaryKey:@"StudioNode"];
    // Ask for Documents access as the foreground app before spawning the local server.
    if (![NSData dataWithContentsOfFile:[root stringByAppendingPathComponent:@"manage.mjs"]]) {
        [self fail:@"请确认博客项目仍在原处。如果项目在「文稿」中，请在系统设置的「隐私与安全性 → 文件与文件夹」允许写作台访问文稿。"];
        return;
    }
    NSTask *task = [NSTask new];
    task.executableURL = [NSURL fileURLWithPath:node];
    task.arguments = @[@"scripts/mac-studio/start.mjs"];
    task.currentDirectoryURL = [NSURL fileURLWithPath:root isDirectory:YES];
    NSMutableDictionary *env = NSProcessInfo.processInfo.environment.mutableCopy;
    env[@"PATH"] = [NSString stringWithFormat:@"%@:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",node.stringByDeletingLastPathComponent];
    env[@"PORT"] = fallback ? @"0" : @"43210";
    env[@"GIT_TERMINAL_PROMPT"] = @"0";
    task.environment = env;
    NSPipe *output = [NSPipe pipe];
    task.standardOutput = output;
    task.standardError = NSFileHandle.fileHandleWithNullDevice;
    task.terminationHandler = ^(NSTask *finished) {
        dispatch_async(dispatch_get_main_queue(), ^{
            if (self.server != finished) return;
            self.server = nil;
            // Never open an unverified service when the preferred port is occupied.
            if (!fallback && !self.home && finished.terminationStatus != 0) {
                [self start:YES];
                return;
            }
            [self fail:@"本机写作服务已停止。请重新打开写作台。若仍无法启动，请检查项目依赖。"];
        });
    };
    NSError *error = nil;
    self.server = task;
    if (![task launchAndReturnError:&error]) {
        [self fail:@"无法启动 Node.js。请检查项目位置和安装写作台时使用的 Node.js 版本。"];
        return;
    }
    // Only use the URL reported by our own child's successful listen callback.
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0), ^{
        NSData *chunk = [output.fileHandleForReading availableData];
        NSString *line = [[NSString alloc] initWithData:chunk encoding:NSUTF8StringEncoding];
        NSString *prefix = @"写作台  http://127.0.0.1:";
        NSInteger port = [line hasPrefix:prefix] ? [line substringFromIndex:prefix.length].integerValue : 0;
        dispatch_async(dispatch_get_main_queue(), ^{
            if (self.server != task || !task.running || chunk.length == 0) return;
            if (port < 1 || port > 65535 || (!fallback && port != 43210)) {
                [self fail:@"无法确认本机写作台的地址，请重新打开。"];
                return;
            }
            NSURL *home = [NSURL URLWithString:[NSString stringWithFormat:@"http://127.0.0.1:%ld/",(long)port]];
            [self checkEndpoint:home forTask:task];
        });
    });
}

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    if (!self.check) {
        self.icon = [NSStatusBar.systemStatusBar statusItemWithLength:NSSquareStatusItemLength];
        NSImage *glyph = [NSImage imageWithSize:NSMakeSize(18,18) flipped:NO drawingHandler:^BOOL(NSRect rect) {
            [NSColor.blackColor setFill];
            [NSColor.blackColor setStroke];
            NSBezierPath *frame = [NSBezierPath bezierPathWithRoundedRect:NSMakeRect(2,2,14,14) xRadius:2 yRadius:2];
            frame.lineWidth = 1.5;
            [frame stroke];
            NSRectFill(NSMakeRect(8.25,2,1.5,14));
            NSRectFill(NSMakeRect(2,8.25,14,1.5));
            NSRectFill(NSMakeRect(9,9,6.5,6.5));
            return YES;
        }];
        glyph.template = YES;
        self.icon.button.image = glyph;
        self.icon.button.toolTip = @"亮着的窗写作台";
        NSMenu *menu = [NSMenu new];
        self.address = [menu addItemWithTitle:@"正在启动写作台…" action:nil keyEquivalent:@""];
        [menu addItemWithTitle:@"打开写作台" action:@selector(show:) keyEquivalent:@"o"].target = self;
        [menu addItem:NSMenuItem.separatorItem];
        [menu addItemWithTitle:@"退出写作台" action:@selector(terminate:) keyEquivalent:@"q"];
        self.icon.menu = menu;
    }
    [self start:NO];
}
@end

int main(int argc, const char **argv) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        Studio *delegate = [Studio new];
        delegate.check = argc == 2 && strcmp(argv[1],"--check") == 0;
        app.delegate = delegate;
        [app run];
    }
    return 0;
}
