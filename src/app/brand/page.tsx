import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { marked } from "marked";
import { Footer, Header } from "@/site/chrome";
import styles from "@/site/docs.module.css";

export const metadata: Metadata = { title: "Brand book", description: "Arcade's principles, writing rules, colour, type, spacing, shape and motion." };

export default function Brand() {
  const html = marked.parse(fs.readFileSync(path.join(process.cwd(), "design-system", "README.md"), "utf8"), { async: false });
  return (
    <>
      <Header current="brand" />
      <main className={styles.main}>
        <p className={styles.eyebrow}>Guidelines</p>
        <h1 className={styles.title}>Brand book</h1>
        <div className={styles.prose} dangerouslySetInnerHTML={{ __html: html }} />
      </main>
      <Footer />
    </>
  );
}
