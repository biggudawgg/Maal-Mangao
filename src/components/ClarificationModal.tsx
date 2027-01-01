import React from 'react';
import { Sheet } from './ShopUI.tsx';
import type { ClarificationRequest } from '../shared/types.ts';

interface ClarificationModalProps {
  clarification: ClarificationRequest;
  isBusy: boolean;
  onSelectOption: (option: string) => void;
  onDismiss: () => void;
}

export const ClarificationModal: React.FC<ClarificationModalProps> = ({
  clarification,
  isBusy,
  onSelectOption,
  onDismiss,
}) => {
  const [typed, setTyped] = React.useState('');
  return (
    <Sheet title="Confirm item" close={onDismiss}>
      <p>{clarification.question}</p>
      <div className="mm-list-menu">
        {clarification.options.map((option) => (
          <button key={option} disabled={isBusy} onClick={() => onSelectOption(option)}>
            {option}
          </button>
        ))}
      </div>
      <form
        className="mm-fields"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim() && !isBusy) onSelectOption(typed.trim());
        }}
      >
        <label>
          Exact item or brand
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type a name" />
        </label>
        <button className="mm-solid" disabled={!typed.trim() || isBusy}>
          Use item
        </button>
      </form>
      <button className="mm-link mm-wide" disabled={isBusy} onClick={onDismiss}>
        Cancel
      </button>
    </Sheet>
  );
};
