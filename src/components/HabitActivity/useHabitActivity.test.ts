import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { confirmRemoval } from '../Dialog/confirmRemoval';
import { useHabitActivity } from './useHabitActivity';

const { remove } = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock('informed', () => ({ useArrayFieldItemApi: () => ({ remove }) }));
vi.mock('../Dialog/confirmRemoval', () => ({ confirmRemoval: vi.fn() }));
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

it('evita confirmaciones duplicadas y solo notifica cambios tras eliminar', async () => {
    let finish!: (confirmed: boolean) => void;
    vi.mocked(confirmRemoval).mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            })
    );
    const changed = vi.fn();
    const { result } = renderHook(() => useHabitActivity(changed));
    let pending!: Promise<void>;
    act(() => {
        pending = result.current.requestRemoval();
        void result.current.requestRemoval();
    });
    expect(confirmRemoval).toHaveBeenCalledOnce();
    expect(remove).not.toHaveBeenCalled();
    await act(async () => {
        finish(false);
        await pending;
    });
    expect(changed).not.toHaveBeenCalled();
    act(() => {
        pending = result.current.requestRemoval();
    });
    await act(async () => {
        finish(true);
        await pending;
    });
    expect(remove).toHaveBeenCalledOnce();
    expect(changed).toHaveBeenCalledOnce();
});

it('aborta al desmontar e ignora una confirmación tardía', async () => {
    let finish!: (confirmed: boolean) => void;
    vi.mocked(confirmRemoval).mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            })
    );
    const changed = vi.fn();
    const { result, unmount } = renderHook(() => useHabitActivity(changed));
    let pending!: Promise<void>;
    act(() => {
        pending = result.current.requestRemoval();
    });
    const signal = vi.mocked(confirmRemoval).mock.calls[0][3];
    unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => {
        finish(true);
        await pending;
    });
    expect(remove).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
});
