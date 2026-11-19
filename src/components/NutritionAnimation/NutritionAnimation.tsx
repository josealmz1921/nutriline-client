import { LottieLight } from 'lottie-react';
import { LuSalad } from 'react-icons/lu';
import plate from './healthy-plate.json';
import { useNutritionAnimation } from './useNutritionAnimation';
import styles from './NutritionAnimation.module.css';

export default function NutritionAnimation() {
    const { failed, subscriptions } = useNutritionAnimation();
    if (failed)
        return (
            <LuSalad
                className={styles.animation}
                aria-hidden="true"
            />
        );
    return (
        <LottieLight
            className={styles.animation}
            src={plate}
            renderer="svg"
            loop
            autoplay
            subscriptions={subscriptions}
            aria-hidden="true"
        />
    );
}
