export function getInitials(name) {
  if (!name) return 'E';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateInputValue(isoString) {
  if (!isoString) return '';
  return String(isoString).slice(0, 10);
}

export function getDueBadge(dueDate, isCompleted) {
  if (!dueDate) return null;
  const datePart = String(dueDate).slice(0, 10);
  const target = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const label = target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  if (isCompleted) {
    return { text: `Due ${label}`, tone: 'neutral' };
  }
  if (target < today) {
    return { text: `Overdue (${label})`, tone: 'overdue' };
  }
  if (target.getTime() === today.getTime()) {
    return { text: 'Due Today', tone: 'today' };
  }
  return { text: `Due ${label}`, tone: 'upcoming' };
}

export function exportNotesToCsv(notes) {
  const escapeCell = (val) => {
    const str = val == null ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = ['ID', 'Title', 'Details', 'Priority', 'DueDate', 'Completed', 'CreatedAt'];
  const rows = notes.map((n) => [
    n.id,
    n.title,
    n.content || '',
    n.priority || 'Medium',
    n.dueDate ? String(n.dueDate).slice(0, 10) : '',
    n.isCompleted ? 'Yes' : 'No',
    n.createdAt || '',
  ]);

  const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `employee-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateStrongPassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;

  const pick = (chars) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return chars[arr[0] % chars.length];
  };

  const result = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = result.length; i < length; i += 1) {
    result.push(pick(all));
  }
  for (let i = result.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.join('');
}
