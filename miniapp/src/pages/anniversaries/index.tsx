import { SpacePicker } from '../../components/SpacePicker';
import { Image, Text, View } from '@tarojs/components';
import { useDidShow } from '@tarojs/taro';
import { useRef, useState } from 'react';
import { getAnniversaries, type Anniversary } from '../../api/anniversary';
import { EmptyState } from '../../components/EmptyState';
import { PageShell } from '../../components/PageShell';
import { useAppStore } from '../../store/appStore';
import { requireLogin } from '../../utils/auth';
import { getAnniversaryDisplayText } from '../../utils/format';
import './index.scss';

export default function AnniversariesPage() {
  const [items, setItems] = useState<Anniversary[]>([]);
  const requestId = useRef(0);
  const [loading, setLoading] = useState(false);

  async function loadItems() {
    if (!requireLogin()) return;
    const current = ++requestId.current;
    setLoading(true);
    setItems([]);
    try {
      const relationshipId = useAppStore.getState().selectedRelationshipId;
      const data = await getAnniversaries({ relationshipId, page: 1, size: 30 });
      if (current === requestId.current) setItems(data);
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }

  useDidShow(() => {
    if (!requireLogin()) return;
    useAppStore.getState().refreshRelationshipsAndTheme().then(loadItems, loadItems);
  });

  return (
    <PageShell>
      <View className="page anniversaries-page">
        <SpacePicker onChange={loadItems} />
        <Text className="anniversaries-title">纪念日</Text>
        {items.length ? (
          items.map((item) => (
            <View className={`anniversary-card card anniversary-card--${item.displayType || 'COUNTDOWN'}`} key={item.id}>
              {item.backgroundUrl ? <Image className="anniversary-card__image" src={item.backgroundUrl} mode="aspectFill" /> : null}
              <View className="anniversary-card__mask">
                <Text className="anniversary-card__name">{item.title}</Text>
                <Text className="anniversary-card__count">{item.dayCount || 0}</Text>
                <Text className="anniversary-card__text">{getAnniversaryDisplayText(item)}</Text>
                <Text className="anniversary-card__space">{item.relationshipName || ''}</Text>
              </View>
            </View>
          ))
        ) : (
          <EmptyState title={loading ? '加载中...' : '暂无纪念日'} />
        )}
      </View>
    </PageShell>
  );
}
