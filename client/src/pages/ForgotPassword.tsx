import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, authApi } from '../api';
import { AuthShell } from '../components/AuthShell';
import { Notice, Segmented } from '../components/Bits';
import { SfIcon } from '../components/SfIcon';

type Tab = 'request' | 'complete';

export function ForgotPasswordPage() {
  const [tab, setTab] = useState<Tab>('request');
  const [username, setUsername] = useState('');
  const [pickupCode, setPickupCode] = useState('');
  const [note, setNote] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (tab === 'request') {
        const result = await authApi.requestPasswordReset({ username: username.trim(), pickupCode, note });
        setMessage(result.message);
      } else {
        const result = await authApi.completePasswordReset({
          username: username.trim(),
          pickupCode,
          newPassword,
        });
        setMessage(result.message);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '提交失败，请稍后再试');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <Link to="/login" className="auth-back">
        <SfIcon name="chevron-left" size={16} /> 返回登录
      </Link>
      <h1 className="auth-title">找回密码</h1>
      <p className="auth-sub">
        提交申请并记住取件码，管理员审核通过后即可用取件码重置密码。
      </p>
      <Segmented
        value={tab}
        onChange={(value) => {
          setTab(value);
          setError('');
          setMessage('');
        }}
        options={[
          { value: 'request', label: '提交申请' },
          { value: 'complete', label: '重置密码' },
        ]}
      />
      <form className="form" onSubmit={submit} style={{ marginTop: 14 }}>
        <label className="field">
          <span className="field-label">用户名</span>
          <input
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="请输入注册时的用户名"
          />
        </label>
        <label className="field">
          <span className="field-label">取件码（4–8 位字母或数字）</span>
          <input
            className="input"
            value={pickupCode}
            onChange={(event) => setPickupCode(event.target.value)}
            placeholder="请牢记这个取件码"
          />
        </label>
        {tab === 'request' ? (
          <label className="field">
            <span className="field-label">备注（可选）</span>
            <input
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="告诉管理员你是谁，方便审核"
            />
          </label>
        ) : (
          <label className="field">
            <span className="field-label">新密码</span>
            <input
              className="input"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="至少 4 位"
            />
          </label>
        )}
        {error ? <Notice type="error">{error}</Notice> : null}
        {message ? <Notice type="success">{message}</Notice> : null}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '提交中…' : tab === 'request' ? '提交申请' : '重置密码'}
        </button>
      </form>
      <p className="auth-footnote">重置申请由管理员在后台审核，审核通过后取件码只能使用一次</p>
    </AuthShell>
  );
}
