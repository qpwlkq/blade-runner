// If the menu bar app is force-quit, also retire its local editor.
const owner = process.ppid
setInterval(() => {
  if (process.ppid !== owner) process.kill(process.pid,'SIGTERM')
},3000).unref()
await import('../../manage.mjs')
