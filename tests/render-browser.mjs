import {chromium} from 'playwright-core'

// The public collection accepts self-contained WebGL experiments. A headless
// runner can use software rendering even without a GPU.
// Match Chrome's scale to the emulated DPR, including isolated iframe processes.
export function renderBrowser(scale=1){
 return chromium.launch({channel:'chrome',args:[
   '--mute-audio','--enable-unsafe-swiftshader','--force-device-scale-factor='+scale
 ]})
}
