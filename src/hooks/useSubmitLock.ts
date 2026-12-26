import { useCallback, useRef, useState } from 'react';

export const useSubmitLock = () => {
    const isLockedRef = useRef(false);
    const [isLocked, setIsLocked] = useState(false);

    const acquire = useCallback(() => {
        if (isLockedRef.current) return false;
        isLockedRef.current = true;
        setIsLocked(true);
        return true;
    }, []);

    const release = useCallback(() => {
        isLockedRef.current = false;
        setIsLocked(false);
    }, []);

    return { isLocked, acquire, release };
};
