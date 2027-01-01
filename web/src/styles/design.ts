import type { ThemeConfig } from 'antd';

// Ant generates tints from literal colors. Read each CSS palette once, before the first render.
function readTheme(className: string): ThemeConfig {
  const sample = document.createElement('div');
  sample.className = className;
  document.body.append(sample);
  const styles = getComputedStyle(sample);
  const value = (name: string) => styles.getPropertyValue('--ll-' + name).trim();
  const primary = value('primary');
  const soft = value('surface-muted');
  const theme: ThemeConfig = {
    token: {
      fontFamily: value('font'), fontSize: 15, fontSizeSM: 13, fontSizeLG: 16,
      colorPrimary: primary, colorPrimaryHover: value('primary-hover'), colorPrimaryActive: value('primary-active'),
      colorPrimaryBg: value('primary-soft'), colorLink: primary, colorLinkHover: value('primary-hover'),
      colorInfo: value('info'), colorSuccess: value('success'), colorWarning: value('warning'), colorError: value('danger'),
      colorText: value('body'), colorTextHeading: value('text'), colorTextSecondary: value('text-muted'),
      colorTextTertiary: value('text-muted'), colorTextPlaceholder: value('text-subtle'), colorBorder: value('border'), colorBorderSecondary: value('border-soft'),
      colorBgLayout: value('bg'), colorBgContainer: value('surface'), colorFillAlter: soft,
      borderRadius: 12, borderRadiusLG: 16, borderRadiusSM: 8,
      controlHeight: 40, controlHeightLG: 48, controlHeightSM: 32,
      boxShadowSecondary: value('shadow-md'), motionEaseOut: value('ease'),
    },
    components: {
      Button: {
        borderRadius: 99, borderRadiusLG: 99, borderRadiusSM: 99, fontWeight: 550,
        defaultShadow: 'none', primaryShadow: 'none', dangerShadow: 'none', paddingInline: 20,
      },
      Card: { headerHeight: 56, headerFontSize: 20 },
      Select: { optionSelectedBg: value('primary-soft'), optionActiveBg: soft },
      Table: { headerBg: soft, headerSplitColor: 'transparent', headerColor: value('text-muted'), rowHoverBg: soft },
      Input: { activeShadow: 'none' },
      Tabs: { itemSelectedColor: primary, inkBarColor: primary, horizontalItemGutter: 24 },
      Segmented: { trackBg: value('bg-soft'), trackPadding: 4 },
      Skeleton: { gradientFromColor: soft, gradientToColor: value('bg-soft') },
    },
  };
  sample.remove();
  return theme;
}

export const silver = readTheme('theme-grayscale');
export const bloom = readTheme('theme-colorful');
