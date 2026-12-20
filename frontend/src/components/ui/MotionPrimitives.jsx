import { useCallback, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

export function TiltCard3D({ children, className = '', maxTilt = 8, as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  const frame = useRef(0);
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [state, setState] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });

  const handleMove = useCallback(
    (event) => {
      if (reduceMotion || !ref.current) return;
      const { clientX, clientY } = event;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const px = (clientX - rect.left) / rect.width;
        const py = (clientY - rect.top) / rect.height;
        setState({
          rx: (0.5 - py) * maxTilt * 2,
          ry: (px - 0.5) * maxTilt * 2,
          mx: px * 100,
          my: py * 100,
        });
      });
    },
    [maxTilt, reduceMotion]
  );

  const handleLeave = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setHovered(false);
    setState((prev) => ({ ...prev, rx: 0, ry: 0 }));
  }, []);

  const transform = reduceMotion
    ? undefined
    : `perspective(1000px) rotateX(${state.rx}deg) rotateY(${state.ry}deg) translateZ(${hovered ? 6 : 0}px)`;

  return (
    <Tag
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative rounded-2xl border border-line bg-ink-2 ${className}`}
      style={{
        transform,
        transition: 'transform 180ms ease-out',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      }}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-2xl"
        style={{
          opacity: hovered ? 1 : 0,
          transition: 'opacity 250ms ease',
          background: `radial-gradient(260px circle at ${state.mx}% ${state.my}%, rgba(198, 244, 50, 0.55), transparent 65%)`,
          padding: '1px',
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{
          opacity: hovered ? 1 : 0,
          transition: 'opacity 250ms ease',
          background: `radial-gradient(320px circle at ${state.mx}% ${state.my}%, rgba(198, 244, 50, 0.07), transparent 70%)`,
        }}
      />
      <div className="relative" style={{ transform: 'translateZ(20px)' }}>
        {children}
      </div>
    </Tag>
  );
}

export function RevealSection({
  children,
  className = '',
  delay = 0,
  y = 40,
  scale = 0.97,
  duration = 0.7,
  as = 'div',
  ...rest
}) {
  const reduceMotion = useReducedMotion();
  const Component = motion[as] ?? motion.div;

  return (
    <Component
      className={className}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y, scale }}
      whileInView={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0 }}
      transition={{ duration: reduceMotion ? 0.2 : duration, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function StaggerGrid({ children, className = '', stagger = 0.05, delayChildren = 0.02, ...rest }) {
  const reduceMotion = useReducedMotion();

  const container = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : stagger,
        delayChildren: reduceMotion ? 0 : delayChildren,
      },
    },
  };

  return (
    <motion.div
      className={className}
      variants={container}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0 }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '', y = 28, ...rest }) {
  const reduceMotion = useReducedMotion();

  const item = {
    hidden: reduceMotion ? { opacity: 0 } : { opacity: 0, y, scale: 0.97 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: reduceMotion ? 0.2 : 0.6, ease: EASE },
    },
  };

  return (
    <motion.div className={className} variants={item} {...rest}>
      {children}
    </motion.div>
  );
}
