import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Form, Input, message, Typography } from 'antd';
import { AxiosError } from 'axios';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { ApiResult } from '../api/request';
import { login } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { AuthLayout } from '../components/AuthLayout';

interface LoginFormValues {
  account: string;
  password: string;
}

export function Login() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const saveLogin = useAuthStore((state) => state.login);
  const [submitting, setSubmitting] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const handleSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const response = await login(values);
      saveLogin(response.data.data);
      messageApi.success(t('auth.loginSuccess'));
      navigate('/');
    } catch (error) {
      const axiosError = error as AxiosError<ApiResult<unknown>>;
      messageApi.error(axiosError.response?.data?.message || t('auth.loginFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      {contextHolder}
      <Form name="login" size="large" requiredMark={false} layout="vertical" onFinish={handleSubmit}>
        <Form.Item name="account" label={t('auth.account')} rules={[{ required: true, message: t('auth.accountRequired') }]}>
          <Input autoComplete="username" prefix={<UserOutlined />} placeholder={t('auth.accountPlaceholder')} />
        </Form.Item>
        <Form.Item name="password" label={t('auth.password')} rules={[{ required: true, message: t('auth.passwordRequired') }]}>
          <Input.Password autoComplete="current-password" prefix={<LockOutlined />} placeholder={t('auth.passwordPlaceholder')} />
        </Form.Item>
        <Button className="auth-submit" type="primary" htmlType="submit" loading={submitting} block>
          {t('auth.login')}
        </Button>
      </Form>
      <Typography.Paragraph className="auth-link">
        {t('auth.noAccount')} <Link to="/register">{t('auth.signUpNow')}</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
}
