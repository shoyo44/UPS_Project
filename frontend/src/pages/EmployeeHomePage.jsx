import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/useAuth';
import {
  exportNotesToCsv,
  formatDateTime,
  getDueBadge,
  getInitials,
  toDateInputValue,
} from '../utils/format';

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High'];

export default function EmployeeHomePage() {
  const { auth } = useAuth();
  const { profile } = useOutletContext();

  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [error, setError] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newPriority, setNewPriority] = useState('Medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [creating, setCreating] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [clearingCompleted, setClearingCompleted] = useState(false);

  const displayName = profile?.fullName || auth?.fullName || 'Employee';

  useEffect(() => {
    let active = true;
    api
      .getNotes()
      .then((data) => {
        if (active) setNotes(data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load items.');
      })
      .finally(() => {
        if (active) setLoadingNotes(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = notes.length;
    const completed = notes.filter((n) => n.isCompleted).length;
    return { total, completed, pending: total - completed };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (statusFilter === 'pending' && note.isCompleted) return false;
      if (statusFilter === 'completed' && !note.isCompleted) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        (note.content && note.content.toLowerCase().includes(q)) ||
        (note.priority && note.priority.toLowerCase().includes(q))
      );
    });
  }, [notes, searchQuery, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setError('');
    setCreating(true);
    try {
      const created = await api.createNote({
        title: newTitle.trim(),
        content: newContent.trim() || null,
        priority: newPriority,
        dueDate: newDueDate ? `${newDueDate}T00:00:00` : null,
      });
      setNotes((prev) => [created, ...prev]);
      setNewTitle('');
      setNewContent('');
      setNewPriority('Medium');
      setNewDueDate('');
    } catch (err) {
      setError(err.message || 'Failed to create item.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleComplete = async (note) => {
    setError('');
    try {
      const updated = await api.updateNote(note.id, {
        title: note.title,
        content: note.content,
        priority: note.priority || 'Medium',
        dueDate: note.dueDate || null,
        isCompleted: !note.isCompleted,
      });
      setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
    } catch (err) {
      setError(err.message || 'Failed to update item.');
    }
  };

  const startEdit = (note) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content || '');
    setEditPriority(note.priority || 'Medium');
    setEditDueDate(toDateInputValue(note.dueDate));
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditContent('');
    setEditPriority('Medium');
    setEditDueDate('');
  };

  const handleSaveEdit = async (note) => {
    if (!editTitle.trim()) return;
    setError('');
    setSavingEdit(true);
    try {
      const updated = await api.updateNote(note.id, {
        title: editTitle.trim(),
        content: editContent.trim() || null,
        priority: editPriority,
        dueDate: editDueDate ? `${editDueDate}T00:00:00` : null,
        isCompleted: note.isCompleted,
      });
      setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
      cancelEdit();
    } catch (err) {
      setError(err.message || 'Failed to save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await api.deleteNote(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (editingId === id) {
        cancelEdit();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete item.');
    }
  };

  const handleClearCompleted = async () => {
    if (stats.completed === 0) return;
    setError('');
    setClearingCompleted(true);
    try {
      await api.clearCompletedNotes();
      setNotes((prev) => prev.filter((n) => !n.isCompleted));
    } catch (err) {
      setError(err.message || 'Failed to clear completed items.');
    } finally {
      setClearingCompleted(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="welcome-banner card">
        <div className="welcome-left">
          <div className="avatar avatar-lg">
            {profile?.profilePictureUrl ? (
              <img src={profile.profilePictureUrl} alt={displayName} />
            ) : (
              <span>{getInitials(displayName)}</span>
            )}
          </div>
          <div>
            <p className="eyebrow">Employee Home</p>
            <h1>Welcome, {displayName}!</h1>
            <p className="muted">
              Manage your daily tasks and notes below, or visit your profile to update your details,
              password, and profile picture.
            </p>
          </div>
        </div>
        <Link to="/employee/profile" className="btn btn-outline">
          Go to Profile
        </Link>
      </section>

      <section className="stats-grid" aria-label="Task summary">
        <div className="stat-card card">
          <span className="stat-label">Total Items</span>
          <strong className="stat-value">{stats.total}</strong>
        </div>
        <div className="stat-card card">
          <span className="stat-label">Pending</span>
          <strong className="stat-value stat-pending">{stats.pending}</strong>
        </div>
        <div className="stat-card card">
          <span className="stat-label">Completed</span>
          <strong className="stat-value stat-completed">{stats.completed}</strong>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>My Tasks &amp; Notes</h2>
          <p className="muted">
            Create, prioritize, set due dates, search, filter, export, edit, or delete your items.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleCreate} className="create-note-form">
          <div className="form-row">
            <div className="form-field flex-1">
              <label htmlFor="noteTitle">Title</label>
              <input
                id="noteTitle"
                type="text"
                placeholder="Add a task or note title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                maxLength={200}
              />
            </div>
            <div className="form-field flex-2">
              <label htmlFor="noteContent">Details (optional)</label>
              <input
                id="noteContent"
                type="text"
                placeholder="Write details..."
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
              />
            </div>
            <div className="form-field priority-field">
              <label htmlFor="notePriority">Priority</label>
              <select
                id="notePriority"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field due-field">
              <label htmlFor="noteDueDate">Due Date</label>
              <input
                id="noteDueDate"
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
              />
            </div>
            <div className="form-action-end">
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? 'Adding...' : 'Add Item'}
              </button>
            </div>
          </div>
        </form>

        <div className="toolbar-row">
          <input
            type="search"
            className="search-input"
            placeholder="Search tasks & notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="filter-pills" role="group" aria-label="Filter items">
            {['all', 'pending', 'completed'].map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>

          <div className="toolbar-actions">
            {filteredNotes.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => exportNotesToCsv(filteredNotes)}
              >
                Export CSV
              </button>
            )}

            {stats.completed > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={clearingCompleted}
                onClick={handleClearCompleted}
              >
                {clearingCompleted ? 'Clearing...' : `Clear Completed (${stats.completed})`}
              </button>
            )}
          </div>
        </div>

        {loadingNotes ? (
          <p className="muted empty-state">Loading your items...</p>
        ) : filteredNotes.length === 0 ? (
          <p className="muted empty-state">
            {notes.length === 0
              ? 'No items yet. Add your first task or note above.'
              : 'No items match your search or filter.'}
          </p>
        ) : (
          <ul className="note-list">
            {filteredNotes.map((note) => {
              const priority = note.priority || 'Medium';
              const dueBadge = getDueBadge(note.dueDate, note.isCompleted);
              return (
                <li key={note.id} className={`note-item ${note.isCompleted ? 'completed' : ''}`}>
                  {editingId === note.id ? (
                    <div className="note-edit-box">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={200}
                        placeholder="Title"
                      />
                      <input
                        type="text"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        placeholder="Details"
                      />
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value)}
                        aria-label="Edit priority"
                      >
                        {PRIORITY_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        className="edit-date-input"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        aria-label="Edit due date"
                      />
                      <div className="note-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(note)}
                        >
                          {savingEdit ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={cancelEdit}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <label className="note-check">
                        <input
                          type="checkbox"
                          checked={note.isCompleted}
                          onChange={() => handleToggleComplete(note)}
                        />
                        <div className="note-text">
                          <div className="note-title-row">
                            <span className="note-title">{note.title}</span>
                            <span className={`priority-badge priority-${priority.toLowerCase()}`}>
                              {priority}
                            </span>
                            {dueBadge && (
                              <span className={`due-badge due-${dueBadge.tone}`}>
                                {dueBadge.text}
                              </span>
                            )}
                          </div>
                          {note.content && <span className="note-content">{note.content}</span>}
                          <span className="note-timestamp">
                            {note.updatedAt
                              ? `Updated ${formatDateTime(note.updatedAt)}`
                              : `Created ${formatDateTime(note.createdAt)}`}
                          </span>
                        </div>
                      </label>
                      <div className="note-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => startEdit(note)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(note.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
