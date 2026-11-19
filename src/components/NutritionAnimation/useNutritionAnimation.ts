import { useState } from 'react';

export function useNutritionAnimation() {
    const [failed, setFailed] = useState(false);
    return { failed, subscriptions: { error: () => setFailed(true) } };
}
