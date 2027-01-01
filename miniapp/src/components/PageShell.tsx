import { View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, type ReactNode } from 'react';
import { useAppStore } from '../store/appStore';

export function PageShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  const scenic = useAppStore((state) =>
    state.theme === 'auto' ? state.hasCoupleRelationship : state.theme === 'colorful'
  );

  useEffect(() => {
    const backgroundColor = scenic ? '#fcf7f0' : '#efeff0';
    Taro.setNavigationBarColor({ frontColor: '#000000', backgroundColor }).catch(() => undefined);
    Taro.setTabBarStyle({
      backgroundColor: scenic ? '#fffefa' : '#ffffff',
      selectedColor: scenic ? '#b63d48' : '#26272b',
      color: scenic ? '#736578' : '#606167'
    }).catch(() => undefined);
  }, [scenic]);

  return <View className={`${scenic ? 'theme-colorful' : 'theme-grayscale'} ${className}`}>{children}</View>;
}
