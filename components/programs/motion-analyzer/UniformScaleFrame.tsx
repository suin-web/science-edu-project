'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/**
 * 콘텐츠는 PC 설계 너비(1024px)로 배치하고, 화면에 맞춰 전체를 동일 비율로 축소합니다.
 * CSS transform은 문서의 레이아웃 높이를 바꾸지 않으므로 외부 영역의 높이도
 * (콘텐츠 원래 높이 x 배율)로 맞춰 페이지 스크롤과 다음 요소가 겹치지 않게 합니다.
 */
const DESIGN_WIDTH = 1024;

export default function UniformScaleFrame({ children }: { children: ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(0);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const measure = () => {
      // 부모 영역 너비를 사용하므로 SCIIT의 카드/모달/iframe 내부에서도 동작합니다.
      const availableWidth = viewport.clientWidth;
      const nextScale = Math.min(1, Math.max(0.01, availableWidth / DESIGN_WIDTH));
      // transform이 적용되어도 offsetHeight는 변경되지 않은 실제 레이아웃 높이입니다.
      const nextHeight = content.offsetHeight;
      setScale(previous => Math.abs(previous - nextScale) < 0.0001 ? previous : nextScale);
      setContentHeight(previous => previous === nextHeight ? previous : nextHeight);
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(viewport);
    resizeObserver.observe(content);
    window.addEventListener('resize', measure);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div
      ref={viewportRef}
      className="relative mx-auto w-full max-w-[1024px]"
      style={{ height: Math.ceil(contentHeight * scale) }}
    >
      <div
        ref={contentRef}
        style={{
          width: DESIGN_WIDTH,
          position: 'absolute',
          top: 0,
          left: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}
