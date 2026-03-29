
import React, { useEffect, useState } from 'react';
import { PowerupType } from '../types';
import { POWERUPS_DATA } from '../constants';

import RetroIcon from './RetroIcon';

export interface BuyNotification {
  itemId: PowerupType;
  count: number;
  timestamp: number;
}

export interface BuyNotificationToastProps {
  notifications: BuyNotification[];
  onNotificationComplete: (timestamp: number) => void;
}

const BuyNotificationToast: React.FC<BuyNotificationToastProps> = ({ notifications, onNotificationComplete }) => {
  const [current, setCurrent] = useState<BuyNotification | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (notifications.length > 0) {
      // If we have a current notification, check if it's been updated (same timestamp but different count)
      if (current) {
        const updated = notifications.find(n => n.timestamp === current.timestamp);
        if (updated && updated.count !== current.count) {
          // Update the current notification with new count (this will reset the timer via the second useEffect)
          setCurrent(updated);
          setVisible(true); // Ensure it's visible
        }
      } else {
        // Show the first notification
        setCurrent(notifications[0]);
        setVisible(true);
      }
    }
  }, [notifications, current]);

  useEffect(() => {
    if (current && visible) {
      // Hide after duration (reset timer if count changes)
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(() => {
          onNotificationComplete(current.timestamp);
          setCurrent(null); // Clear to allow next one
        }, 200); // Wait for exit animation
      }, 1500); // Faster disappear time

      return () => clearTimeout(timer);
    }
  }, [current, visible, onNotificationComplete]);

  if (!current) return null;

  const powerupData = POWERUPS_DATA.find(p => p.id === current.itemId);
  if (!powerupData) return null;

  const countText = current.count > 1 ? ` x${current.count}` : '';

  // Retro Design:
  // - Hard pixel corners (rounded-none)
  // - Thick borders
  // - Solid backgrounds (no blur)
  // - Pixel fonts
  // - Hard drop shadows

  return (
    <div
      className={`fixed z-[100] transition-all duration-300 transform 
        ${visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}
        bottom-20 left-4 right-4 md:bottom-8 md:right-8 md:left-auto md:w-auto
      `}
    >
      <div
        className="relative bg-[#000044] border-4 p-4 flex items-center gap-4 shadow-[8px_8px_0px_rgba(0,0,0,0.5)]"
        style={{
          borderColor: powerupData.color,
          imageRendering: 'pixelated',
          fontFamily: '"Press Start 2P", monospace'
        }}
      >
        {/* Inner Border Line for extra retro feel */}
        <div className="absolute inset-1 border-2 border-white/10 pointer-events-none" />

        {/* Icon Container */}
        <div
          className="w-16 h-16 flex items-center justify-center text-4xl bg-black/50 border-2 relative shrink-0"
          style={{
            borderColor: powerupData.color
          }}
        >
          <RetroIcon name={powerupData.icon as any} size={32} />
          {current.count > 1 && (
            <div
              className="absolute -top-3 -right-3 bg-yellow-400 text-black text-[10px] font-bold px-2 py-1 border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,1)]"
            >
              {current.count}
            </div>
          )}
        </div>

        {/* Text Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div
            className="text-[10px] uppercase tracking-widest mb-2 leading-none"
            style={{ color: powerupData.color }}
          >
            ACQUIRED!
          </div>
          <div className="text-white text-sm md:text-base leading-tight truncate drop-shadow-md">
            {powerupData.name}{countText}
          </div>
        </div>

        {/* Decorative Corner Pixel */}
        <div className="absolute top-0 left-0 w-2 h-2 bg-white opacity-20" />
        <div className="absolute bottom-0 right-0 w-2 h-2 bg-white opacity-20" />
      </div>
    </div>
  );
};

export default BuyNotificationToast;
