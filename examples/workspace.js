import '../dist/lib/index.js'

// Session data only. Reloading the page restores the sample project.
const lists = [
  ['All tasks', '#318f81'],
  ['Research', '#aa74b3'],
  ['Photography', '#d08a30'],
  ['Route', '#568bc6'],
]
const tasks = [
  { title: 'Mark the northern viewpoint', list: 3, notes: 'Add a stop above the tree line before the descent.' },
  { title: 'Pack the wide-angle lens', list: 2, notes: 'Bring a polarizer for reflections on the water.' },
  { title: 'Identify wildflowers', list: 1, notes: 'Compare the field guide with last summer’s notes.' },
  { title: 'Sketch the shoreline', list: 1, notes: 'Use the old jetty as a reference point.' },
  { title: 'Plan a sunrise shot', list: 2, notes: 'Frame the ridge from the eastern shore.' },
  { title: 'Download the topographic map', list: 3, notes: 'Save an offline copy for the group.', done: true },
  { title: 'Charge camera batteries', list: 2, notes: 'Include the spare pack.', done: true },
]
const $ = selector => document.querySelector(selector)
const tabs = $('vi-tabs')
const editor = $('vi-window')
const dialog = $('vi-dialog')
const toast = $('vi-toast')
const title = $('#title')
const notes = $('#detail')
const category = $('#category')
let filter = 0
let order = 'recent'
let draft

function element(parent, tag, text = '') {
  const el = document.createElement(tag)
  el.textContent = text
  parent.append(el)
  return el
}

const filters = lists.map(([name, color], i) => {
  if (i) category.append(new Option(name, i))
  const button = element($('vi-sidebar'), 'button')
  element(button, 'i').style.setProperty('--tag', color)
  button.append(name)
  const count = element(button, 'span')
  button.onclick = () => {
    filter = i
    tabs.value = 'active'
    refresh()
  }
  return { button, count }
})

function taskCard(parent, task) {
  const card = element(parent, 'vi-card')
  const check = element(card, 'vi-checkbox')
  check.label = task.title
  check.checked = !!task.done
  check.onchange = () => {
    const index = [...parent.children].indexOf(card)
    task.done = check.checked
    refresh()
    const next = parent.children[Math.min(index, parent.children.length - 1)]
    const target = next.querySelector('vi-checkbox') ?? parent
    target.updateComplete.then(() => {
      if (target.isConnected) target.focus({ preventScroll: true })
    })
    toast.show(task.done ? 'Task completed' : 'Moved back to To do')
  }
  const button = element(card, 'button')
  button.setAttribute('aria-label', 'Edit ' + task.title)
  button.onclick = () => edit(task)
  const text = element(button, 'span')
  text.className = 'description'
  element(text, 'strong', task.title)
  if (task.notes) element(text, 'small', task.notes)
  const label = element(button, 'span')
  label.className = 'tag'
  element(label, 'i').style.setProperty('--tag', lists[task.list][1])
  label.append(lists[task.list][0])
}

function refresh() {
  const complete = tasks.filter(task => task.done).length
  $('#count').textContent = complete + ' of ' + tasks.length + ' tasks complete'
  $('vi-progress').value = tasks.length ? complete / tasks.length * 100 : 0
  $('#heading').textContent = lists[filter][0]
  filters.forEach(({ button, count }, i) => {
    button.setAttribute('aria-pressed', String(i === filter))
    count.textContent = tasks.filter(task => !task.done && (!i || i === task.list)).length
  })
  const visible = tasks.filter(task => !filter || task.list === filter)
  if (order === 'title') visible.sort((a, b) => a.title.localeCompare(b.title))
  if (order === 'list') visible.sort((a, b) => a.list - b.list)
  for (const panel of tabs.children) {
    const done = panel.getAttribute('value') === 'done'
    const items = visible.filter(task => !!task.done === done)
    panel.replaceChildren()
    for (const task of items) taskCard(panel, task)
    if (!items.length) {
      element(panel, 'p', done ? 'Completed tasks will appear here.' : 'No tasks left on this list.').className = 'empty'
    }
  }
}

$('vi-menu').onclick = event => {
  if (!(event.target instanceof HTMLButtonElement)) return
  order = event.target.value
  refresh()
  toast.show('Sorted · ' + event.target.textContent)
}
$('#mode').onchange = event => $('vi-theme').mode = event.target.checked ? 'dark' : 'light'
$('#lamp').onchange = event => $('vi-aura').disabled = !event.target.checked
$('#notes').onchange = event => tabs.classList.toggle('no-notes', !event.target.checked)

// Keep the editor within the visible portion of the workspace on narrow screens.
editor.bounds = () => {
  const area = $('vi-aura').getBoundingClientRect()
  return { top: Math.max(0, -area.top), left: 0, width: area.width, height: Math.min(innerHeight, area.height) }
}
editor.minimum = { width: 290, height: 200 }
function showEditor() {
  $('#resume').hidden = true
  editor.show($('#add')).then(() => {
    if (document.activeElement === editor && !editor.hidden && !editor.closing)
      title.focus({ preventScroll: true })
  })
}

function edit(existing = null) {
  if (draft !== undefined) {
    if (editor.hidden) showEditor()
    else title.focus()
    toast.show('Save or cancel the open task first.')
    return
  }
  draft = existing
  editor.caption = existing ? 'Edit task' : 'New task'
  editor.setAttribute('aria-label', editor.caption)
  title.value = existing?.title ?? ''
  category.value = String(existing?.list ?? (filter || 1))
  notes.value = existing?.notes ?? ''
  $('#remove').hidden = !existing
  const top = editor.bounds().top
  editor.style.top = top + Math.max(0, (innerHeight - 430) / 2) + 'px'
  showEditor()
}

$('#add').onclick = () => edit()
$('#cancel').onclick = () => editor.close()
$('#resume').onclick = showEditor
editor.addEventListener('vi-minimize', () => {
  $('#resume').hidden = false
  toast.show('Draft minimized. Resume editing below.')
})
editor.addEventListener('vi-close', () => {
  draft = undefined
  $('#resume').hidden = true
})

$('form').onsubmit = event => {
  event.preventDefault()
  if (editor.closing) return
  if (!title.value.trim()) {
    toast.show('Enter a title for this task.')
    title.focus()
    return
  }
  const task = draft ?? {}
  if (!draft) tasks.unshift(task)
  Object.assign(task, { title: title.value.trim(), notes: notes.value.trim(), list: Number(category.value) })
  if (filter && filter !== task.list) filter = task.list
  tabs.value = task.done ? 'done' : 'active'
  refresh()
  toast.show(draft ? 'Task saved' : 'Task added')
  editor.close()
}

$('#remove').onclick = () => dialog.show()
$('#keep').onclick = () => dialog.close()
$('#confirm').onclick = () => {
  const index = tasks.indexOf(draft)
  if (index < 0) return
  tasks.splice(index, 1)
  dialog.close('delete')
  editor.close()
  refresh()
  toast.show('Task deleted')
}
refresh()
