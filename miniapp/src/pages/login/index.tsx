import sunset from '../../assets/sunset.webp';
import { Button, Image, Text, View } from '@tarojs/components';
import Taro, { useLoad } from '@tarojs/taro';
import { useState } from 'react';
import { wechatLogin } from '../../api/auth';
import { PageShell } from '../../components/PageShell';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { redirectHomeIfLoggedIn } from '../../utils/auth';
import './index.scss';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const refreshRelationshipsAndTheme = useAppStore((state) => state.refreshRelationshipsAndTheme);
  const refreshUnreadCount = useAppStore((state) => state.refreshUnreadCount);

  useLoad(() => {
    redirectHomeIfLoggedIn();
  });

  async function handleWechatLogin() {
    setLoading(true);
    try {
      const wxLogin = await Taro.login();
      if (!wxLogin.code) {
        throw new Error('未获取到微信登录凭证');
      }
      const result = await wechatLogin(wxLogin.code);
      login(result.token, result.user);
      await Promise.allSettled([refreshRelationshipsAndTheme(), refreshUnreadCount()]);
      Taro.switchTab({ url: '/pages/home/index' });
    } catch (error) {
      Taro.showToast({
        title: (error as Error).message || '微信登录失败，请确认后端已支持微信登录',
        icon: 'none'
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell className="login-page">
      <Image className="login-scene scene-image" src={sunset} mode="aspectFill" />
      <View className="login-card card">
        <Text className="login-logo">LifeLink</Text>
        <Text className="login-slogan">记录我们生活的每一帧</Text>
        <Button className="primary-button login-button" loading={loading} onClick={handleWechatLogin}>
          微信登录
        </Button>
      </View>
    </PageShell>
  );
}
