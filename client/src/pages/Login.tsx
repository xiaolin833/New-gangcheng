import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api';
import { AuthShell } from '../components/AuthShell';
import { Notice } from '../components/Bits';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('请输入用户名和密码');
      return;
    }
    setBusy(true);
    try {
      const user = await login(username.trim(), password);
      navigate(user.isAdmin ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '登录失败，请稍后再试');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-logo">城</div>
      <h1 className="auth-title">欢迎回到新港城</h1>
      <p className="auth-sub">用你的账号登录，继续在唐城挖宝、对战、结识新朋友。</p>
      <form className="form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field-label">用户名</span>
          <input
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="请输入用户名或自定义 ID"
            autoComplete="username"
          />
        </label>
        <label className="field">
          <span className="field-label">密码</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="请输入密码"
            autoComplete="current-password"
          />
          <Link to="/forgot-password" className="form-hint">
            忘记密码？
          </Link>
        </label>
        {error ? <Notice type="error">{error}</Notice> : null}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '登录中…' : '登录'}
        </button>
      </form>
      <p className="auth-switch">
        还没有账号？<Link to="/register">注册一个</Link>
      </p>
      <p className="auth-footnote">管理员账号：Admin / 12345678，在普通登录页登录后自动进入管理后台</p>
    </AuthShell>
  );
}
