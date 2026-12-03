'use client';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { CardFace } from './ScratchCard';
import type { Series } from '@/lib/model';

export default function CardFan({ series }: { series: Series }) {
 const reduce = useReducedMotion();
 const rotateX = useSpring(0, { stiffness: 150, damping: 25 });
 const rotateY = useSpring(0, { stiffness: 150, damping: 25 });
 const reset = () => { rotateX.set(0); rotateY.set(0); };
 return <div className="card-fan" onPointerMove={event => {
  if (reduce || event.pointerType !== 'mouse') return;
  const bounds = event.currentTarget.getBoundingClientRect();
  rotateX.set((.5 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))) * 10);
  rotateY.set((Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)) - .5) * 14);
 }} onPointerLeave={reset} onPointerCancel={reset}>
  <motion.div className="fan-tilt" style={{ rotateX: reduce ? 0 : rotateX, rotateY: reduce ? 0 : rotateY }}>
   {[-2, -1, 0, 1, 2].map((i, index) => <motion.div key={i} className={`fan-card fan-${index}`}
    initial={reduce ? false : { opacity: 0, rotate: 0, x: 0, y: 30 }}
    animate={{ opacity: 1, rotate: i * 10, x: i * 55, y: Math.abs(i) * 28 }}
    whileHover={reduce ? undefined : { y: Math.abs(i) * 28 - 12, transition: { duration: .22, ease: [.16, 1, .3, 1] } }}
    transition={{ duration: reduce ? 0 : .7, delay: reduce ? 0 : index * .07, ease: [.16, 1, .3, 1] }}>
    <CardFace series={series} index={index} />
   </motion.div>)}
  </motion.div>
 </div>;
}
