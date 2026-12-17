// Shared by the writing, experiment and film editors. Only the local server serves this file.
;(() => {
  const token = document.currentScript.dataset.key
  document.currentScript.removeAttribute('data-key')
  const editor = window.authoring
  const trigger = document.querySelector('#publish-site')
  const label = trigger.querySelector('span')
  const website = 'https://qpwlkq.github.io/blade-runner/'
  const actions = 'https://github.com/qpwlkq/blade-runner/actions'
  const panel = document.createElement('dialog')
  panel.id = 'publish-panel'
  panel.setAttribute('aria-labelledby', 'publish-heading')
  panel.setAttribute('aria-describedby', 'publish-message')
  panel.innerHTML = `
    <div class="pub-top">
      <div class="pub-brand"><svg aria-hidden="true" viewBox="0 0 40 26"><path d="M18 20H10C-2 20 2 3 12 3H30C42 3 38 20 28 20H21M21 3L17 25"/></svg>亮着的窗</div>
      <button id="publish-close" type="button" aria-label="关闭发布面板" autofocus><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
    </div>
    <div class="pub-body">
      <h2 id="publish-heading"></h2>
      <p id="publish-message" role="status"></p>
      <ol class="pub-steps" aria-label="发布进度"><li>检查内容</li><li>同步到 GitHub</li><li>网站上线</li></ol>
      <ul id="publish-changes" aria-label="本次发布内容"></ul>
      <p id="publish-note"></p>
      <div class="pub-links">
        <a href="/release/" target="_blank" rel="noopener" id="publish-preview">预览整站 ↗</a>
        <a href="/release/directory.html" target="_blank" rel="noopener" id="publish-directory">预览目录 ↗</a>
        <a target="_blank" rel="noopener" id="publish-log">查看部署记录 ↗</a>
        <button type="button" id="publish-history" hidden>上次发布</button>
        <button type="button" id="publish-refresh">重新检查</button>
        <button type="button" id="publish-build">仅生成本机预览</button>
      </div>
    </div>
    <div class="pub-buttons">
      <button type="button" id="publish-back">继续编辑</button>
      <button type="button" class="pub-primary" id="publish-save">保存并检查</button>
      <button type="button" class="pub-primary" id="publish-confirm">确认发布</button>
      <button type="button" class="pub-primary" id="publish-track">更新进度</button>
      <a class="pub-primary" target="_blank" rel="noopener" id="publish-visit">打开网站 ↗</a>
    </div>`
  document.body.append(panel)
  const el = name => panel.querySelector('#publish-' + name)
  const steps = panel.querySelector('.pub-steps')
  const names = {post:'文章',work:'作品',both:'作品与文章',experiment:'实验',film:'影片',image:'图片'}
  const verbs = {add:'新增',update:'更新',remove:'撤下'}
  const routes = {post:'post',work:'work',both:'work',experiment:'lab',film:'film'}
  const ongoing = state => ['publishing','pushed','deploying'].includes(state)
  const checking = state => ['checking','building'].includes(state)
  const flight = 'studio.activeRelease'
  let last = {state:'idle'}, timer, sequence = 0, viewKey = ''
  function element(name, value, cls) {
    const item = document.createElement(name)
    item.textContent = value
    if (cls) item.className = cls
    return item
  }
  function pathFor(change) {
    if (!change.slug || !Object.hasOwn(routes,change.kind) || change.action === 'remove') return ''
    return '#' + routes[change.kind] + '/' + encodeURIComponent(change.slug)
  }
  function showChanges(changes, state) {
    const list = el('changes')
    const live = state === 'live'
    const key = JSON.stringify([state, changes])
    if (key === viewKey) return
    viewKey = key
    list.replaceChildren()
    list.hidden = !changes.length
    for (const change of changes) {
      const row = document.createElement('li')
      const verb = element('span',verbs[change.action] || '更新','pub-action')
      row.dataset.action = change.action
      const info = element('div','', 'pub-info')
      const title = element('strong',change.title || change.path)
      info.append(title)
      const detail = document.createElement('details')
      detail.append(element('summary',(names[change.kind] || '文件')+' · 查看路径'),element('code',change.path))
      info.append(detail)
      row.append(verb,info)
      const route = pathFor(change)
      if (route && ['live','ready'].includes(state)) {
        const a = element('a', live ? '打开 ↗' : '预览 ↗')
        a.href = (live ? website : '/release/') + route
        a.target = '_blank'
        a.rel = 'noopener'
        a.setAttribute('aria-label',(live ? '打开' : '预览') + change.title)
        const links = element('div','','pub-row-links')
        links.append(a)
        if (live) {
          const copy = element('button','复制链接')
          copy.type = 'button'
          copy.onclick = async () => {
            try {
              await navigator.clipboard.writeText(a.href)
              copy.textContent = '已复制'
              setTimeout(()=>{ copy.textContent = '复制链接' },1800)
            } catch {
              window.prompt('复制这条公开链接', a.href)
            }
          }
          links.append(copy)
        }
        row.append(links)
      }
      list.append(row)
    }
  }
  function render(result) {
    last = result
    const {state, message, changes = [], retry, commit} = result
    const ready = state === 'ready', live = state === 'live', error = state === 'failed'
    const pending = ongoing(state), working = checking(state) || pending
    const removable = changes.some(c=>c.action==='remove')
    const run = state === 'unknown' || !!commit || pending || live
    const titles = {
      unsaved:'先保存当前修改', checking:'正在检查网站', building:'正在生成预览', built:'本机预览已准备好',
      ready:retry?'继续上次发布':changes.length?'确认发布内容':'没有待发布的更改',
      publishing:'正在同步内容', pushed:'已同步到 GitHub', deploying:'网站部署中', live:'网站已上线',
      failed:commit?'部署未完成':'发布未完成', unknown:'正在等待部署结果', disconnected:'暂时无法获取状态'
    }
    const header = el('heading')
    header.textContent = titles[state] || '发布网站'
    panel.dataset.state = state
    panel.setAttribute('aria-busy',String(working))
    const summary = ready && changes.length
      ? (retry ? '上次推送未确认。' : '')+'请核对全站改动。确认后，以下内容会同步到公开仓库并更新网站。'
      : message
    if (el('message').textContent !== summary) el('message').textContent = summary || ''
    const step = live ? 3 : state === 'publishing' ? 1 : run ? 2 : 0
    steps.hidden = ['unsaved','built','building','disconnected','busy'].includes(state)
    for (const [i,node] of [...steps.children].entries()) {
      node.dataset.step = i < step || (i === 0 && ready) ? 'done' : i > step ? 'later' : error ? 'error' : 'current'
      if (i === step) node.setAttribute('aria-current','step')
      else node.removeAttribute('aria-current')
    }
    showChanges(changes,state)
    const notes = []
    if (ready) {
      if (editor.draft?.() && !retry) notes.push('当前内容勾选了草稿。要公开它，请返回编辑，取消勾选后再保存。')
      else if (!changes.length) notes.push('新增或修改内容后，取消勾选「草稿」并保存，再次检查。')
      if (removable) notes.push('撤下的内容不会再显示在网站上，公开仓库的历史记录仍可能保留副本。')
    } else if (pending) notes.push('可以关闭面板继续写作。点「查看进度」可回到这里。')
    else if (state === 'built') notes.push('预览不包含草稿。本次没有上传任何文件。')
    el('note').hidden = !notes.length
    el('note').textContent = notes.join(' ')
    el('preview').hidden = !(state === 'built' || ready)
    el('directory').hidden = el('preview').hidden && !live
    el('directory').href = live ? website+'directory.html' : '/release/directory.html'
    el('directory').textContent = live ? '查看全站目录 ↗' : '预览目录 ↗'
    el('history').hidden = true
    el('log').hidden = !run || state === 'publishing'
    el('log').href = result.url?.startsWith(actions+'/') ? result.url : actions
    el('refresh').hidden = working || ['unsaved','disconnected','busy'].includes(state)
    el('build').hidden = !(error && !commit)
    el('save').hidden = state !== 'unsaved'
    el('confirm').hidden = !ready || !changes.length || !result.id
    el('confirm').disabled = el('confirm').hidden
    el('confirm').textContent = retry ? '确认重试' : removable && changes.every(c=>c.action==='remove') ? '确认撤下' : '确认发布'
    el('track').hidden = !['unknown','disconnected'].includes(state) && !(error && commit)
    el('visit').hidden = !live
    el('visit').href = website
    el('back').textContent = working ? '后台继续' : live ? '完成' : '继续编辑'
    label.textContent = pending || (!panel.open && (live || state==='unknown')) ? '查看进度' : '发布网站'
    try {
      if (pending) sessionStorage.setItem(flight,'1')
      else if (state !== 'disconnected') sessionStorage.removeItem(flight)
    } catch {} // The editor works without browser storage.
  }

  async function api(action,id) {
    const response = await fetch('/api/publish', {
      method:'POST',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Token':token},
      body:JSON.stringify({action,id}),signal:AbortSignal.timeout(25000)
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || '无法完成请求，请重新检查。')
    return data
  }
  // Invalidate slow replies when a newer action starts. Only an explicit click can send "publish".
  async function run(action,id) {
    clearTimeout(timer)
    const current = ++sequence
    if (action === 'publish') render({state:'publishing',message:'正在核对刚才的清单并同步。',changes:last.changes})
    if (action === 'preview' || action === 'build') {
      render({state:action==='build'?'building':'checking',message:'正在生成不含草稿的页面，检查资源和链接。'})
    }
    try {
      const result = await api(action,id)
      if (current !== sequence) return
      if (result.state === 'idle') throw new Error('没有正在执行的任务，请重新检查。')
      render(result)
      if (result.state === 'ready') {
        // Showing the previous deployment must not replace the approval for this preview.
        const history = await api('last').catch(()=>null)
        if (current === sequence && history?.commit) el('history').hidden = false
      }
      if (ongoing(result.state) || (checking(result.state) && panel.open) ||
          (result.state === 'unknown' && result.url && panel.open)) {
        const tracking = Boolean(result.commit)
        timer = setTimeout(()=>run(tracking?'last':'status'),tracking ? 6000 : 500)
      }
    } catch (err) {
      if (current !== sequence) return
      const disconnected = err instanceof TypeError || err.name === 'TimeoutError' || err instanceof SyntaxError
      render(disconnected
        ? {state:'disconnected', message:'暂时连不上本机写作台。请确认应用仍在运行，再更新进度。'}
        : {state:'failed',message:err.message})
    }
  }
  async function open() {
    if (panel.open) return
    if (ongoing(last.state) || ['live','unknown','disconnected'].includes(last.state)) {
      panel.showModal()
      if (last.state !== 'live') run(last.commit?'last':'status')
      return
    }
    if (editor.busy()) {
      render({state:'busy',message:'正在读取或保存当前内容，请稍后再试。'})
      panel.showModal()
      return
    }
    if (editor.dirty()) {
      render({state:'unsaved',message:'先将修改保存到本机，再核对本次发布的全部内容。确认发布前不会上传。'})
      panel.showModal()
      return
    }
    panel.showModal()
    run('preview')
  }
  el('save').onclick = async () => {
    panel.close()
    trigger.disabled = true
    try {
      if (!editor.busy() && await editor.save()) await open()
    } finally { trigger.disabled = false }
  }
  el('confirm').onclick = () => {
    if (last.state === 'ready' && last.id && panel.open) run('publish',last.id)
  }
  el('refresh').onclick = () => {
    if (editor.dirty()) {
      render({state:'unsaved',message:'先将最新修改保存到本机，再核对本次发布的内容。'})
    } else if (!editor.busy()) run('preview')
  }
  el('history').onclick = () => run('last')
  el('build').onclick = () => run('build')
  el('track').onclick = () => run(last.commit?'last':'status')
  el('back').onclick = el('close').onclick = () => panel.close()
  panel.addEventListener('close',()=>{
    if (['live','unknown','disconnected'].includes(last.state)) {
      clearTimeout(timer)
      last = {state:'idle'}
      label.textContent = '发布网站'
    }
  })
  if (location.protocol !== 'file:') {
    trigger.disabled = false
    trigger.onclick = open
    try { if (sessionStorage.getItem(flight)) run('status') } catch {}
  }
})()
