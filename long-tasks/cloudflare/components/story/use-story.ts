'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

import { useMyPicture, type MyPicture } from '@/lib/my-picture';

import { NightScene } from './night-scene';

const READ = 3_200;

/** You ask, it answers, you leave, and you come back. */
export type Chat = 'asking' | 'answered' | 'closed' | 'open';

/** What the scene shows comes from the server. Only the chat opens and closes by itself. */
export function useStory(drawing: RefObject<SVGSVGElement | null>): { picture: MyPicture; chat: Chat; openChat: () => void; closeChat: () => void } {
  const picture = useMyPicture();
  const { pictureId, started, report } = picture;
  const [opened, setOpened] = useState<{ pictureId?: string; chat: Chat }>({ chat: 'closed' });
  const scene = useRef<NightScene>(undefined);
  const exposures = report?.exposures ?? 0;
  const chat = !pictureId ? 'asking' : opened.pictureId === pictureId ? opened.chat : started ? 'answered' : 'closed';

  useEffect(() => {
    scene.current = new NightScene(drawing.current!);
  }, [drawing]);

  // Nobody has to wait for the work, so the chat closes when its answer was read
  useEffect(() => {
    if (chat !== 'answered') return;
    const timer = setTimeout(() => setOpened({ pictureId, chat: 'closed' }), READ);
    return () => clearTimeout(timer);
  }, [chat, pictureId]);

  useEffect(() => void scene.current?.showChat(chat !== 'closed'), [chat]);
  useEffect(() => scene.current?.showSky(report?.status === 'asking'), [report?.status]);
  useEffect(() => scene.current?.showNews(chat === 'open'), [chat]);
  useEffect(() => {
    if (exposures > 0) scene.current?.flash();
  }, [exposures]);

  return {
    picture,
    chat,
    openChat: () => setOpened({ pictureId, chat: 'open' }),
    closeChat: () => setOpened({ pictureId, chat: 'closed' }),
  };
}
