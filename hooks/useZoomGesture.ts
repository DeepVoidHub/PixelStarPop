
import React, { useRef, useCallback } from 'react';

export const useZoomGesture = (
    onTransformChange: (x: number, y: number, scale: number) => void
) => {
    // State using refs for performance (no re-renders on every frame)
    const transform = useRef({ x: 0, y: 0, k: 1 });
    const isDragging = useRef(false);
    const lastPos = useRef<{ x: number, y: number } | null>(null);
    const pinchStartDist = useRef<number | null>(null);
    const pinchStartScale = useRef<number>(1);
    const lastTouches = useRef<TouchList | null>(null);

    // Inertia variables
    const velocity = useRef({ x: 0, y: 0 });
    const lastTime = useRef(0);
    const inertiaFrame = useRef<number>(0);

    const applyTransform = () => {
        onTransformChange(transform.current.x, transform.current.y, transform.current.k);
    };

    // Calculate distance between two touches
    const getTouchDistance = (touch1: Touch, touch2: Touch): number => {
        const dx = touch1.clientX - touch2.clientX;
        const dy = touch1.clientY - touch2.clientY;
        return Math.sqrt(dx * dx + dy * dy);
    };

    // Get center point between two touches
    const getTouchCenter = (touch1: Touch, touch2: Touch): { x: number, y: number } => {
        return {
            x: (touch1.clientX + touch2.clientX) / 2,
            y: (touch1.clientY + touch2.clientY) / 2
        };
    };

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        isDragging.current = true;
        lastPos.current = { x: e.clientX, y: e.clientY };
        velocity.current = { x: 0, y: 0 };
        cancelAnimationFrame(inertiaFrame.current);
    }, []);

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
        if (!isDragging.current || !lastPos.current) return;

        const dx = e.clientX - lastPos.current.x;
        const dy = e.clientY - lastPos.current.y;

        const now = performance.now();
        const dt = now - lastTime.current;
        lastTime.current = now;

        if (dt > 0) {
            // Calculate velocity for inertia
            velocity.current = { x: dx, y: dy };
        }

        transform.current.x += dx;
        transform.current.y += dy;
        lastPos.current = { x: e.clientX, y: e.clientY };

        applyTransform();
    }, []);

    const handlePointerUp = useCallback((e: React.PointerEvent) => {
        e.currentTarget.releasePointerCapture(e.pointerId);
        isDragging.current = false;
        lastPos.current = null;
        pinchStartDist.current = null;

        // Start inertia
        const friction = 0.95;
        const loop = () => {
            if (isDragging.current) return; // Stop if user taps again
            if (Math.abs(velocity.current.x) < 0.1 && Math.abs(velocity.current.y) < 0.1) return;

            transform.current.x += velocity.current.x;
            transform.current.y += velocity.current.y;

            velocity.current.x *= friction;
            velocity.current.y *= friction;

            applyTransform();
            inertiaFrame.current = requestAnimationFrame(loop);
        };
        loop();
    }, []);

    const handleWheel = useCallback((e: React.WheelEvent) => {
        e.preventDefault(); // Prevent page scroll

        const scaleAmount = -e.deltaY * 0.001;
        const newScale = Math.min(4, Math.max(0.05, transform.current.k * (1 + scaleAmount)));

        // Zoom towards mouse pointer
        // worldX = (screenX - transX) / scale
        // newTransX = screenX - worldX * newScale

        const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const worldX = (mouseX - transform.current.x) / transform.current.k;
        const worldY = (mouseY - transform.current.y) / transform.current.k;

        transform.current.x = mouseX - worldX * newScale;
        transform.current.y = mouseY - worldY * newScale;
        transform.current.k = newScale;

        applyTransform();
    }, []);

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        const touches = e.touches;

        if (touches.length === 2) {
            // Start pinch gesture
            e.preventDefault();
            const distance = getTouchDistance(touches[0], touches[1]);
            pinchStartDist.current = distance;
            pinchStartScale.current = transform.current.k;
            lastTouches.current = touches;
            isDragging.current = false; // Disable dragging during pinch
        } else if (touches.length === 1) {
            // Start single touch drag
            isDragging.current = true;
            lastPos.current = { x: touches[0].clientX, y: touches[0].clientY };
            velocity.current = { x: 0, y: 0 };
            cancelAnimationFrame(inertiaFrame.current);
        }
    }, []);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        const touches = e.touches;

        if (touches.length === 2 && pinchStartDist.current !== null) {
            // Handle pinch zoom
            e.preventDefault();
            const distance = getTouchDistance(touches[0], touches[1]);
            const scale = distance / pinchStartDist.current;
            const newScale = Math.min(4, Math.max(0.05, pinchStartScale.current * scale));

            // Zoom towards center of touches
            const center = getTouchCenter(touches[0], touches[1]);
            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
            const centerX = center.x - rect.left;
            const centerY = center.y - rect.top;

            const worldX = (centerX - transform.current.x) / transform.current.k;
            const worldY = (centerY - transform.current.y) / transform.current.k;

            transform.current.x = centerX - worldX * newScale;
            transform.current.y = centerY - worldY * newScale;
            transform.current.k = newScale;

            applyTransform();
        } else if (touches.length === 1 && isDragging.current && lastPos.current) {
            // Handle single touch drag
            const dx = touches[0].clientX - lastPos.current.x;
            const dy = touches[0].clientY - lastPos.current.y;

            const now = performance.now();
            const dt = now - lastTime.current;
            lastTime.current = now;

            if (dt > 0) {
                velocity.current = { x: dx, y: dy };
            }

            transform.current.x += dx;
            transform.current.y += dy;
            lastPos.current = { x: touches[0].clientX, y: touches[0].clientY };

            applyTransform();
        }
    }, []);

    const handleTouchEnd = useCallback((e: React.TouchEvent) => {
        const touches = e.touches;

        if (touches.length === 0) {
            // All touches ended
            isDragging.current = false;
            lastPos.current = null;
            pinchStartDist.current = null;
            lastTouches.current = null;

            // Start inertia if we were dragging
            const friction = 0.95;
            const loop = () => {
                if (isDragging.current) return;
                if (Math.abs(velocity.current.x) < 0.1 && Math.abs(velocity.current.y) < 0.1) return;

                transform.current.x += velocity.current.x;
                transform.current.y += velocity.current.y;

                velocity.current.x *= friction;
                velocity.current.y *= friction;

                applyTransform();
                inertiaFrame.current = requestAnimationFrame(loop);
            };
            loop();
        } else if (touches.length === 1) {
            // One touch remaining - switch to drag mode
            pinchStartDist.current = null;
            lastTouches.current = null;
            isDragging.current = true;
            lastPos.current = { x: touches[0].clientX, y: touches[0].clientY };
        }
    }, []);

    // Manual Zoom To function for initial placement
    const zoomTo = (targetX: number, targetY: number, targetScale: number, viewportW: number, viewportH: number) => {
        // Critical: Stop inertia and any dragging state to prevent fighting
        cancelAnimationFrame(inertiaFrame.current);
        velocity.current = { x: 0, y: 0 };
        isDragging.current = false;

        // Center the target coordinate
        transform.current.k = targetScale;
        transform.current.x = (viewportW / 2) - (targetX * targetScale);
        transform.current.y = (viewportH / 2) - (targetY * targetScale);
        applyTransform();
    };

    return {
        transformRef: transform,
        handlers: {
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: handlePointerUp,
            onPointerLeave: handlePointerUp,
            onWheel: handleWheel,
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd
        },
        zoomTo
    };
};
