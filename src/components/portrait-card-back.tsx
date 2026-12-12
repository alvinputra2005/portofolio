import Image from "next/image";
import { Sparkle } from "lucide-react";
import { motion, type MotionValue } from "motion/react";
import styles from "./portrait-card-back.module.css";

export function PortraitCardBack({ className, opacity }: {
  className: string;
  opacity?: number | MotionValue<number>;
}) {
  return (
    <motion.span className={`${className} ${styles.surface}`} style={{ opacity }} aria-hidden="true">
      <span className={styles.curves} />
      <Sparkle className={`${styles.sparkle} ${styles.first}`} strokeWidth={1} />
      <Sparkle className={`${styles.sparkle} ${styles.second}`} strokeWidth={1} />
      <Sparkle className={`${styles.sparkle} ${styles.third}`} strokeWidth={1} />
      <Image className={styles.emblem} src="/images/portrait-crystal-emblem.webp" alt="" width={192} height={192} loading="eager" unoptimized draggable={false} />
    </motion.span>
  );
}
