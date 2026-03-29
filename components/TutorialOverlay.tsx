import React, { useState, useEffect, useRef } from 'react';
import RetroIcon from './RetroIcon';
import Button from './Button';

export interface TutorialStep {
    targetId?: string; // ID of the element to highlight. If undefined, shows centered modal.
    title: string;
    content: string;
    position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

interface TutorialOverlayProps {
    steps: TutorialStep[];
    onComplete: () => void;
    onSkip?: () => void;
}

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ steps, onComplete, onSkip }) => {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
    const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });

    const currentStep = steps[currentStepIndex];

    // Track window resize
    useEffect(() => {
        const handleResize = () => {
            setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Find target element position
    useEffect(() => {
        if (!currentStep.targetId) {
            setTargetRect(null);
            return;
        }

        const updateRect = () => {
            const element = document.getElementById(currentStep.targetId!);
            if (element) {
                setTargetRect(element.getBoundingClientRect());
            } else {
                // Fallback or retry? For now, if not found, just don't highlight
                setTargetRect(null);
            }
        };

        updateRect();
        // Retry briefly in case of animation/rendering delay
        const timer = setTimeout(updateRect, 100);
        const timer2 = setTimeout(updateRect, 500);

        return () => {
            clearTimeout(timer);
            clearTimeout(timer2);
        };
    }, [currentStepIndex, currentStep.targetId, windowSize]);

    const handleNext = () => {
        if (currentStepIndex < steps.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
        } else {
            onComplete();
        }
    };

    const getTooltipPosition = () => {
        if (!targetRect || currentStep.position === 'center') {
            return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
        }

        const tooltipWidth = 288; // w-72 matches width
        const tooltipHeight = 180; // Estimated height including buttons
        const gap = 16;
        const margin = 16;
        const bottomSafeMargin = 80; // Extra space for Android bottom nav

        // Smart Positioning Logic
        let pos = currentStep.position || 'bottom';

        // Check available space
        const spaceTop = targetRect.top;
        const spaceBottom = windowSize.height - targetRect.bottom;

        // Flip if needed
        if (pos === 'top' && spaceTop < (tooltipHeight + gap + margin) && spaceBottom > spaceTop) {
            pos = 'bottom';
        } else if (pos === 'bottom' && spaceBottom < (tooltipHeight + gap + paddingBottom + margin) && spaceTop > spaceBottom) {
            pos = 'top';
        }

        // Calculate raw coordinates
        let top = 0;
        let left = 0;
        let transform = '';

        switch (pos) {
            case 'top':
                top = targetRect.top - gap;
                left = targetRect.left + targetRect.width / 2;
                transform = 'translate(-50%, -100%)';
                break;
            case 'bottom':
                top = targetRect.bottom + gap;
                left = targetRect.left + targetRect.width / 2;
                transform = 'translate(-50%, 0)';
                break;
            case 'left':
                top = targetRect.top + targetRect.height / 2;
                left = targetRect.left - gap;
                transform = 'translate(-100%, -50%)';
                break;
            case 'right':
                top = targetRect.top + targetRect.height / 2;
                left = targetRect.right + gap;
                transform = 'translate(0, -50%)';
                break;
            default:
                top = targetRect.bottom + gap;
                left = targetRect.left + targetRect.width / 2;
                transform = 'translate(-50%, 0)';
        }

        // Clamp to viewport
        // We calculate the actual top-left of the tooltip to ensure it stays on screen
        // This acts as a final safety net, even if it covers the target slightly, keeping it readable is priority #1
        // But the flip logic above minimizes target occlusion.

        let exactLeft = left;
        let exactTop = top;

        if (transform.includes('translate(-50%, -100%)')) {
            exactLeft -= tooltipWidth / 2;
            exactTop -= tooltipHeight;
        } else if (transform.includes('translate(-50%, 0)')) {
            exactLeft -= tooltipWidth / 2;
        } else if (transform.includes('translate(-100%, -50%)')) {
            exactLeft -= tooltipWidth;
            exactTop -= tooltipHeight / 2;
        } else if (transform.includes('translate(0, -50%)')) {
            exactTop -= tooltipHeight / 2;
        }

        // Clamp horizontal
        if (exactLeft < margin) exactLeft = margin;
        if (exactLeft + tooltipWidth > windowSize.width - margin) exactLeft = windowSize.width - tooltipWidth - margin;

        // Clamp vertical
        if (exactTop < margin) exactTop = margin;
        if (exactTop + tooltipHeight > windowSize.height - bottomSafeMargin) exactTop = windowSize.height - tooltipHeight - bottomSafeMargin;

        return { top: exactTop, left: exactLeft, transform: 'none' };
    };

    // Safe area padding for calculations
    const paddingBottom = typeof window !== 'undefined' ?
        parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat') || '0') : 0;

    return (
        <div className="fixed inset-0 z-[100] pointer-events-none">
            {/* Dimmed Background with optional cutout */}
            <div
                className="absolute inset-0 bg-black/60 transition-all duration-300 pointer-events-auto"
                style={targetRect ? {
                    clipPath: `polygon(
             0% 0%, 
             0% 100%, 
             100% 100%, 
             100% 0%, 
             0% 0%,
             ${targetRect.left}px ${targetRect.top}px,
             ${targetRect.right}px ${targetRect.top}px,
             ${targetRect.right}px ${targetRect.bottom}px,
             ${targetRect.left}px ${targetRect.bottom}px,
             ${targetRect.left}px ${targetRect.top}px
           )`
                } : undefined}
            />

            {/* Spotlight Ring */}
            {targetRect && (
                <div
                    className="absolute border-2 border-[#FFFF00] shadow-[0_0_20px_#FFFF00] animate-pulse rounded-lg pointer-events-none transition-all duration-300"
                    style={{
                        top: targetRect.top - 4,
                        left: targetRect.left - 4,
                        width: targetRect.width + 8,
                        height: targetRect.height + 8,
                    }}
                />
            )}

            {/* Tooltip Card */}
            <div
                className="absolute w-72 retro-panel bg-[#000033] border-2 border-[#4444AA] shadow-2xl p-4 flex flex-col gap-3 transition-all duration-300 pointer-events-auto"
                style={{
                    ...getTooltipPosition(),
                    zIndex: 101
                }}
            >
                <div className="flex justify-between items-start">
                    <h3 className="text-[#FFFF00] retro-font text-lg">{currentStep.title}</h3>
                    <div className="text-[#AAAAAA] text-[10px] retro-font">
                        {currentStepIndex + 1} / {steps.length}
                    </div>
                </div>

                <p className="text-white text-sm leading-relaxed">
                    {currentStep.content}
                </p>

                <div className="flex justify-between mt-2 pt-2 border-t border-[#333366]">
                    {onSkip ? (
                        <button
                            onClick={onSkip}
                            className="px-3 py-1 text-[#AAAAAA] hover:text-white text-xs retro-font"
                        >
                            SKIP
                        </button>
                    ) : <div />}

                    <Button
                        onClick={handleNext}
                        size="sm"
                        className="px-6"
                    >
                        {currentStepIndex === steps.length - 1 ? 'FINISH' : 'NEXT'}
                    </Button>
                </div>

                {/* Arrow pointer styling could be added here if desired */}
            </div>
        </div>
    );
};

export default TutorialOverlay;
