import { useEffect, useState } from 'react';
import { Clock, UserCheck, UserPlus } from 'lucide-react';
import api from '../lib/api';

export default function FriendRequestButton({
  targetUserId,
  currentUserId,
  status,
  disabled = false,
  compact = false,
  onStatusChange,
}) {
  const [localStatus, setLocalStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const currentStatus = localStatus || status || { type: 'none' };

  useEffect(() => {
    setLocalStatus(null);
    setError('');
  }, [targetUserId, status?.type, status?.requestId]);

  if (!targetUserId || !currentUserId || targetUserId === currentUserId) return null;

  async function handleClick() {
    setBusy(true);
    setError('');
    try {
      if (currentStatus.type === 'received') {
        await api.post(`/friends/requests/${currentStatus.requestId}/accept`);
        setLocalStatus({ type: 'friend' });
        onStatusChange?.(targetUserId, { type: 'friend' });
      } else {
        await api.post('/friends/requests', { userId: targetUserId });
        setLocalStatus({ type: 'sent' });
        onStatusChange?.(targetUserId, { type: 'sent' });
      }
    } catch (requestError) {
      setError(requestError.message || 'Could not update friend request');
    } finally {
      setBusy(false);
    }
  }

  const buttonClass = compact
    ? 'inline-flex items-center gap-1 rounded border border-cyan/30 px-2 py-1 text-[10px] font-semibold text-cyan hover:bg-cyan/10 disabled:opacity-50'
    : 'inline-flex items-center gap-1 rounded border border-cyan/30 px-2.5 py-1.5 text-xs font-semibold text-cyan hover:bg-cyan/10 disabled:opacity-50';

  return (
    <span className="inline-flex flex-col items-start gap-1">
      {currentStatus.type === 'friend' ? (
        <span className="inline-flex items-center gap-1 rounded border border-emerald/30 px-2 py-1 text-[10px] font-semibold text-emerald-soft">
          <UserCheck className="h-3 w-3" />
          Friend
        </span>
      ) : currentStatus.type === 'sent' ? (
        <span className="inline-flex items-center gap-1 rounded border border-surface-300 px-2 py-1 text-[10px] text-ink-dim">
          <Clock className="h-3 w-3" />
          Sent
        </span>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={disabled || busy}
          className={buttonClass}
          aria-label={
            currentStatus.type === 'received' ? 'Accept friend request' : 'Send friend request'
          }
        >
          {currentStatus.type === 'received' ? (
            <UserCheck className="h-3.5 w-3.5" />
          ) : (
            <UserPlus className="h-3.5 w-3.5" />
          )}
          {busy
            ? currentStatus.type === 'received'
              ? 'Accepting…'
              : 'Sending…'
            : currentStatus.type === 'received'
              ? 'Accept'
              : 'Add friend'}
        </button>
      )}
      {error && (
        <span role="alert" className="max-w-40 text-[10px] text-danger-soft">
          {error}
        </span>
      )}
    </span>
  );
}
