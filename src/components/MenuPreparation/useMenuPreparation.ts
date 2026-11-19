import { useState } from 'react';
import { useArrayFieldItemApi } from 'informed';

export function useMenuPreparation() {
    const { remove } = useArrayFieldItemApi();
    const [confirming, setConfirming] = useState(false);
    return {
        confirming,
        remove,
        requestRemoval: () => setConfirming(true),
        cancelRemoval: () => setConfirming(false)
    };
}
