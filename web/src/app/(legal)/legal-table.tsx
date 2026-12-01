import type { ReactNode } from "react";
import styles from "./legal.module.css";

export function LegalTable({ children }: { children: ReactNode }) {
  return (
    <div className={styles.tableScroll}>
      <table>{children}</table>
    </div>
  );
}
