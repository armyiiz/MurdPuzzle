import type { Profiles } from '../../types/level';
import { extractEmojiAndText, getIconClass } from '../../utils/emojiHelper';
import { CaseDialog } from './CaseDialog';

type ProfileCategoryKey = keyof Profiles;

type ProfileModalProps = {
  profiles: Profiles;
  activeTab: ProfileCategoryKey;
  selectedProfileIndex: number;
  setSelectedProfileIndex: (index: number | null) => void;
};

export function ProfileModal({ profiles, activeTab, selectedProfileIndex, setSelectedProfileIndex }: ProfileModalProps) {
  const items = profiles[activeTab] ?? [];
  const item = items[selectedProfileIndex];
  if (!item) return null;

  return (
    <CaseDialog title={extractEmojiAndText(item.name).text} onClose={() => setSelectedProfileIndex(null)}>
      <div className="mp-profile-emblem"><i className={getIconClass(activeTab, item.name)} aria-hidden="true" /></div>
      <p>{item.detail}</p>
      {items.length > 1 && (
        <div className="mp-dialog-actions">
          <button className="mp-button mp-button-quiet" type="button" onClick={() => setSelectedProfileIndex((selectedProfileIndex - 1 + items.length) % items.length)}>
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> ก่อนหน้า
          </button>
          <button className="mp-button mp-button-quiet" type="button" onClick={() => setSelectedProfileIndex((selectedProfileIndex + 1) % items.length)}>
            ถัดไป <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </button>
        </div>
      )}
    </CaseDialog>
  );
}
