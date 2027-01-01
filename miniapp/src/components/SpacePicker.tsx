import { Picker, Text, View } from '@tarojs/components';
import { useAppStore } from '../store/appStore';

export function SpacePicker({ onChange }: { onChange: (id?: number) => void }) {
  const { relationships, selectedRelationshipId, setSelectedRelationshipId } = useAppStore();
  if (!relationships.length) return null;
  const names = ['全部空间', ...relationships.map((item) => item.name)];
  const index = relationships.findIndex((item) => item.id === selectedRelationshipId) + 1;
  return (
    <Picker mode="selector" range={names} value={index}
      onChange={(event) => {
        const id = relationships[Number(event.detail.value) - 1]?.id;
        setSelectedRelationshipId(id);
        onChange(id);
      }}
    >
      <View className="space-picker"><Text>{names[index]}</Text><Text className="muted">切换空间 ⌄</Text></View>
    </Picker>
  );
}
