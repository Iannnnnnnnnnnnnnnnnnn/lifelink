import { LockOutlined, MailOutlined, PhoneOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Form, Input, message, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { AuthLayout } from '../components/AuthLayout';

interface RegisterFormValues {
  username: string;
  email?: string;
  phone?: string;
  password: string;
  confirmPassword: string;
}

export function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const handleSubmit = async (values: RegisterFormValues) => {
    if (values.password !== values.confirmPassword) {
      messageApi.error(t('auth.passwordNotMatch'));
      return;
    }
    if (!values.email && !values.phone) {
      messageApi.error(t('auth.emailOrPhoneRequired'));
      return;
    }

    setSubmitting(true);
    try {
      await register({
        username: values.username,
        email: values.email || undefined,
        phone: values.phone || undefined,
        password: values.password,
      });
      messageApi.success(t('auth.registerSuccess'));
      navigate('/login');
    } catch (error) {
      messageApi.error(t('auth.registerFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout register>
      {contextHolder}
      <Form name="register" size="large" requiredMark={false} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          name="username"
          label={t('auth.username')}
          rules={[
            { required: true, message: t('auth.usernameRequired') },
            { min: 3, max: 50, message: t('auth.usernameLength') },
          ]}
        >
          <Input autoComplete="username" prefix={<UserOutlined />} placeholder={t('auth.usernamePlaceholder')} />
        </Form.Item>
        <div className="contact-fields">
          <span>{t('auth.contactHint')}</span>
          <Form.Item name="email" label={t('auth.email')} rules={[{ type: 'email', message: t('auth.emailInvalid') }]}>
            <Input autoComplete="email" type="email" prefix={<MailOutlined />} placeholder={t('auth.emailPlaceholder')} />
          </Form.Item>
          <Form.Item name="phone" label={t('auth.phone')}>
            <Input autoComplete="tel" type="tel" prefix={<PhoneOutlined />} placeholder={t('auth.phonePlaceholder')} />
          </Form.Item>
        </div>
        <Form.Item
          name="password"
          label={t('auth.password')}
          rules={[
            { required: true, message: t('auth.passwordRequired') },
            { min: 6, message: t('auth.passwordLength') },
          ]}
        >
          <Input.Password autoComplete="new-password" prefix={<LockOutlined />} placeholder={t('auth.passwordLength')} />
        </Form.Item>
        <Form.Item name="confirmPassword" label={t('auth.confirmPassword')} rules={[{ required: true, message: t('auth.confirmPasswordRequired') }]}>
          <Input.Password autoComplete="new-password" prefix={<LockOutlined />} placeholder={t('auth.confirmPasswordPlaceholder')} />
        </Form.Item>
        <Button className="auth-submit" type="primary" htmlType="submit" loading={submitting} block>
          {t('auth.register')}
        </Button>
      </Form>
      <Typography.Paragraph className="auth-link">
        {t('auth.alreadyHaveAccount')} <Link to="/login">{t('auth.signInNow')}</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
}
