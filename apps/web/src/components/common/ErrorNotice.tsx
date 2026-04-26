import { getUserFacingError } from '../../lib/errors';

export function ErrorNotice({ error, compact = false }: { error: unknown; compact?: boolean }) {
  const resolved = getUserFacingError(error);

  return (
    <div className={`alert error error-notice${compact ? ' compact' : ''}`}>
      <div className="error-notice-head">
        <strong>{resolved.title}</strong>
      </div>
      <div>{resolved.message}</div>
      {resolved.hint ? <div className="error-hint">提示：{resolved.hint}</div> : null}
      {resolved.technical && !compact ? <div className="error-technical">{resolved.technical}</div> : null}
    </div>
  );
}
