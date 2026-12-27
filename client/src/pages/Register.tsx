import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api';
import { AuthShell } from '../components/AuthShell';
import { Notice } from '../components/Bits';
import { useAuth } from '../context/AuthContext';
import { ANIMALS, cn } from '../lib/game';
import { SfIcon } from '../components/SfIcon';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [userName, setUserName] = useState('');
  const [animal, setAnimal] = useState('fox');
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const [idHint, setIdHint] = useState('');
  const [busy, setBusy] = useState(false);

  const checkUsername = async () => {
    if (!username.trim()) {
      setHint('');
      return;
    }
    try {
      const result = await authApi.checkUsername(username.trim());
      setHint(result.message);
    } catch {
      setHint('');
    }
  };

  const checkUserName = async () => {
    if (!userName.trim()) {
      setIdHint('');
      return;
    }
    try {
      const result = await authApi.checkUserName(userName.trim());
      setIdHint(result.message);
    } catch {
      setIdHint('');
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('请填写用户名和密码');
      return;
    }
    if (password !== confirm) {
      setError('两次输入的密码不一致');
      return;
    }
    setBusy(true);
    try {
      await register({
        username: username.trim(),
        password,
        userName: userName.trim() || undefined,
        animal,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '注册失败，请稍后再试');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <Link to="/login" className="auth-back">
        <SfIcon name="chevron-left" size={16} /> 返回登录
      </Link>
      <h1 className="auth-title">入城登记</h1>
      <p className="auth-sub">选择一只动物作为你的化身，领 100 唐币开始挖宝之旅。</p>
      <form className="form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field-label">用户名</span>
          <input
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            onBlur={checkUsername}
            placeholder="2–16 位汉字、字母、数字或下划线"
            autoComplete="username"
          />
          {hint ? <span className="form-hint">{hint}</span> : null}
        </label>
        <label className="field">
          <span className="field-label">自定义 ID（可选）</span>
          <input
            className="input"
            value={userName}
            onChange={(event) => setUserName(event.target.value)}
            onBlur={checkUserName}
            placeholder="留空自动生成，可随时修改"
          />
          {idHint ? <span className="form-hint">{idHint}</span> : null}
        </label>
        <div className="field">
          <span className="field-label">动物角色</span>
          <div className="animal-grid">
            {ANIMALS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={cn('animal-option', animal === item.key && 'is-active')}
                onClick={() => setAnimal(item.key)}
                title={item.desc}
              >
                <span className="emoji">{item.emoji}</span>
                <span className="name">{item.name}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span className="field-label">密码</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="至少 4 位"
            autoComplete="new-password"
          />
        </label>
        <label className="field">
          <span className="field-label">确认密码</span>
          <input
            className="input"
            type="password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="再次输入密码"
            autoComplete="new-password"
          />
        </label>
        {error ? <Notice type="error">{error}</Notice> : null}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '登记中…' : '登记入城'}
        </button>
      </form>
      <p className="auth-switch">
        已有账号？<Link to="/login">直接登录</Link>
      </p>
    </AuthShell>
  );
}
