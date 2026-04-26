import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/auth';
import { ErrorNotice } from '../components/common/ErrorNotice';
import { useToast } from '../hooks/useToast';
import { getUserFacingError } from '../lib/errors';

export function LoginPage() {
  const { authenticated, login, setup, needsSetup } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);

  if (authenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="login-shell">
      <div className="login-card stack glass-animate-in">
        <div className="page-kicker">Apple 2026 inspired · liquid glass</div>
        <div>
          <h1 className="page-title">Joey Panel</h1>
          <p className="muted">
            {needsSetup
              ? '首次启动：先初始化管理员密码，再进入这台主机的轻量控制面板。'
              : '这是一个偏 CLI-first 的观察窗：更快看状态，更少打扰，更明确边界。'}
          </p>
        </div>

        {submitError ? <ErrorNotice error={submitError} compact /> : null}

        <div className="form-grid">
          <label>
            <div className="muted" style={{ marginBottom: 8 }}>
              管理员密码
            </div>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsSetup ? '设置一个至少 8 位的新密码' : '输入管理员密码'}
            />
          </label>
          <button
            className="button primary"
            disabled={submitting || !password}
            onClick={async () => {
              setSubmitting(true);
              setSubmitError(null);
              try {
                if (needsSetup) {
                  await setup(password);
                  toast.push('success', '管理员密码已初始化', '设置完成');
                } else {
                  await login(password);
                  toast.push('success', '欢迎回来，当前会话已恢复。', '登录成功');
                }
                navigate('/');
              } catch (error) {
                setSubmitError(error);
                const resolved = getUserFacingError(error);
                toast.push('error', resolved.message, resolved.title);
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {submitting ? '提交中…' : needsSetup ? '初始化并登录' : '登录'}
          </button>
        </div>
      </div>
    </div>
  );
}
