'use client'
import { useEffect, useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type List = { id: string; name: string }
type Item = { id: string; list_id: string; text: string; done: boolean; due_date: string | null; position: number; created_at: string }
type Filter = 'all' | 'open' | 'done'

const today = () => new Date().toLocaleDateString('en-CA')
const fmt = (d: string) => new Date(d + 'T00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export default function Home() {
  const router = useRouter()
  const [lists, setLists] = useState<List[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [newList, setNewList] = useState('')
  const [newItem, setNewItem] = useState('')
  const [newDue, setNewDue] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ text: '', due: '' })
  const [modal, setModal] = useState<null | 'rename' | 'delete'>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)

  async function load() {
    const [l, i] = await Promise.all([
      supabase.from('lists').select('id,name').order('created_at'),
      supabase.from('items').select('*').order('position'),
    ])
    if (l.error || i.error) setError('Couldn’t load your lists. Refresh to try again.')
    setLists(l.data ?? []); setItems(i.data ?? [])
    setSel(s => s ?? l.data?.[0]?.id ?? null)
    setLoading(false)
  }
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''))
    load()
  }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setModal(null)
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc)
  }, [])

  const fail = (e: any) => e && setError(e.message)
  const inList = (id: string | null) => items.filter(i => i.list_id === id)
  const openCount = (id: string) => inList(id).filter(i => !i.done).length
  const current = lists.find(l => l.id === sel)
  const all = inList(sel), doneN = all.filter(i => i.done).length
  const pct = all.length ? Math.round((doneN / all.length) * 100) : 0
  const ordered = [...all].sort((a, b) => Number(a.done) - Number(b.done) || a.position - b.position)
  const shown = ordered.filter(i => (filter === 'all' || (filter === 'done') === i.done) && i.text.toLowerCase().includes(q.trim().toLowerCase()))
  const canDrag = filter === 'all' && !q.trim()

  async function addList(e: FormEvent) {
    e.preventDefault(); const name = newList.trim(); if (!name) return
    const { data, error } = await supabase.from('lists').insert({ name }).select('id,name').single()
    if (error) return fail(error)
    setLists([...lists, data]); setSel(data.id); setNewList(''); setError('')
  }
  async function submitModal(e: FormEvent) {
    e.preventDefault(); if (!current) return
    if (modal === 'rename') {
      const name = nameDraft.trim(); if (!name) return
      const { error } = await supabase.from('lists').update({ name }).eq('id', current.id)
      if (error) return fail(error)
      setLists(lists.map(l => l.id === current.id ? { ...l, name } : l))
    } else {
      const { error } = await supabase.from('lists').delete().eq('id', current.id)
      if (error) return fail(error)
      const rest = lists.filter(l => l.id !== current.id)
      setLists(rest); setItems(items.filter(i => i.list_id !== current.id)); setSel(rest[0]?.id ?? null)
    }
    setModal(null)
  }
  async function addItem(e: FormEvent) {
    e.preventDefault(); const text = newItem.trim(); if (!text || !sel) return
    const { data, error } = await supabase.from('items').insert({ list_id: sel, text, due_date: newDue || null }).select('*').single()
    if (error) return fail(error)
    setItems([...items, data]); setNewItem(''); setNewDue(''); setError('')
  }
  async function patch(it: Item, change: Partial<Item>) {
    const { error } = await supabase.from('items').update(change).eq('id', it.id)
    if (error) return fail(error)
    setItems(items.map(i => i.id === it.id ? { ...i, ...change } : i))
  }
  async function saveEdit(e: FormEvent, it: Item) {
    e.preventDefault(); setEditing(null)
    const text = draft.text.trim(); if (!text) return
    await patch(it, { text, due_date: draft.due || null })
  }
  async function remove(it: Item) {
    const { error } = await supabase.from('items').delete().eq('id', it.id)
    if (error) return fail(error)
    setItems(items.filter(i => i.id !== it.id))
  }
  async function drop(target: Item) {
    const moving = items.find(i => i.id === dragId); setDragId(null)
    if (!moving || moving.id === target.id || moving.done || target.done) return
    const open = ordered.filter(i => !i.done)
    const from = open.findIndex(i => i.id === moving.id), to = open.findIndex(i => i.id === target.id)
    const rest = open.filter(i => i.id !== moving.id), t = rest.findIndex(i => i.id === target.id)
    const pos = from < to
      ? (target.position + (rest[t + 1]?.position ?? target.position + 1)) / 2
      : ((rest[t - 1]?.position ?? target.position - 1) + target.position) / 2
    await patch(moving, { position: pos })
  }
  async function clearDone() {
    if (!sel) return
    const { error } = await supabase.from('items').delete().eq('list_id', sel).eq('done', true)
    if (error) return fail(error)
    setItems(items.filter(i => !(i.list_id === sel && i.done)))
  }
  async function logout() { await supabase.auth.signOut(); router.replace('/login'); router.refresh() }

  return (
    <div className="app">
      <header className="top">
        <div className="logo"><span className="mark">✓</span>Tick</div>
        <span className="who">{email}</span>
        <span className="avatar" aria-hidden>{email[0]?.toUpperCase()}</span>
        <button className="ghost" onClick={logout}>Log out</button>
      </header>
      {error && <p className="error banner" role="alert">{error}</p>}
      <div className="cols">
        <nav className="side" aria-label="Your lists">
          <h3>Lists</h3>
          <ul>
            {lists.map(l => (
              <li key={l.id}>
                <button className={'listbtn' + (l.id === sel ? ' on' : '')} aria-current={l.id === sel} onClick={() => { setSel(l.id); setFilter('all') }}>
                  <span>{l.name}</span><span className="badge" aria-label={`${openCount(l.id)} open`}>{openCount(l.id)}</span>
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={addList} className="newlist">
            <input aria-label="New list name" placeholder="+ New list" value={newList} onChange={e => setNewList(e.target.value)} />
          </form>
        </nav>
        <main className="main">
          {loading ? <div className="skel" aria-busy><i /><i /><i /></div> : !current ? (
            <div className="blank"><div className="seal good" aria-hidden>✓</div><h2>Start your first list</h2><p className="muted">Name it in the box on the left, like “Groceries” or “This week”, then press Enter.</p></div>
          ) : (<>
            <div className="head">
              <div><h2>{current.name}</h2><p className="muted">{all.length === 0 ? 'Nothing here yet' : `${openCount(current.id)} open · ${doneN} done`}</p></div>
              <button className="ghost" onClick={() => { setNameDraft(current.name); setModal('rename') }}>Rename</button>
              <button className="ghost danger" onClick={() => setModal('delete')}>Delete</button>
            </div>
            <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Completed"><i style={{ width: pct + '%' }} /></div>
            <form onSubmit={addItem} className="add">
              <input aria-label="New item" placeholder="What needs doing?" value={newItem} onChange={e => setNewItem(e.target.value)} />
              <input type="date" aria-label="Due date" value={newDue} onChange={e => setNewDue(e.target.value)} />
              <button className="primary">Add</button>
            </form>
            <div className="filters" role="group" aria-label="Filter items">
              {(['all', 'open', 'done'] as Filter[]).map(f => (
                <button key={f} className={'chip' + (filter === f ? ' on' : '')} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
              ))}
              <input className="search" type="search" aria-label="Search items" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} />
              {doneN > 0 && <button className="ghost clear" onClick={clearDone}>Clear {doneN} completed</button>}
            </div>
            {shown.length === 0 && <p className="empty">{q.trim() ? 'No items match your search.' : filter === 'all' ? 'Add your first item above. Give it a due date if it has a deadline.' : `No ${filter} items in this list.`}</p>}
            <ul className="items">
              {shown.map(it => {
                const late = !!it.due_date && !it.done && it.due_date < today()
                return (
                  <li key={it.id} className={(it.done ? 'done' : '') + (dragId === it.id ? ' dragging' : '')} draggable={canDrag && !it.done && editing !== it.id}
                    onDragStart={() => setDragId(it.id)} onDragEnd={() => setDragId(null)} onDragOver={e => dragId && e.preventDefault()} onDrop={() => drop(it)}>
                    {canDrag && !it.done && <span className="grip" aria-hidden>⋮⋮</span>}
                    <label className="tick">
                      <input type="checkbox" checked={it.done} onChange={() => patch(it, { done: !it.done })} aria-label={`Mark “${it.text}” as ${it.done ? 'not done' : 'done'}`} />
                      <span className="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                    </label>
                    {editing === it.id ? (
                      <form className="editrow" onSubmit={e => saveEdit(e, it)}>
                        <input autoFocus aria-label="Item text" value={draft.text} onChange={e => setDraft({ ...draft, text: e.target.value })} />
                        <input type="date" aria-label="Due date" value={draft.due} onChange={e => setDraft({ ...draft, due: e.target.value })} />
                        <button className="primary">Save</button>
                        <button type="button" className="ghost" onClick={() => setEditing(null)}>Cancel</button>
                      </form>
                    ) : (<>
                      <span className="txt">{it.text}</span>
                      {it.due_date && <span className={'due' + (late ? ' late' : '')}>{late ? 'Overdue · ' : ''}{fmt(it.due_date)}</span>}
                      <span className="acts">
                        <button className="ghost" onClick={() => { setEditing(it.id); setDraft({ text: it.text, due: it.due_date ?? '' }) }} aria-label={`Edit “${it.text}”`}>Edit</button>
                        <button className="ghost danger" onClick={() => remove(it)} aria-label={`Delete “${it.text}”`}>Delete</button>
                      </span>
                    </>)}
                  </li>
                )
              })}
            </ul>
          </>)}
        </main>
      </div>
      {modal && current && (
        <div className="scrim" onClick={() => setModal(null)}>
          <form className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} onSubmit={submitModal}>
            {modal === 'rename' ? (<>
              <h3>Rename list</h3>
              <input autoFocus aria-label="List name" value={nameDraft} onChange={e => setNameDraft(e.target.value)} />
            </>) : (<>
              <h3>Delete “{current.name}”?</h3>
              <p className="muted">This removes the list and its {all.length} {all.length === 1 ? 'item' : 'items'}. You can’t undo this.</p>
            </>)}
            <div className="mact">
              <button type="button" className="ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className={modal === 'delete' ? 'primary danger-bg' : 'primary'}>{modal === 'rename' ? 'Save name' : 'Delete list'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
