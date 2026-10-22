declare module "*.module.css" {
  const c: Record<string, string>;
  export default c;
}
declare module "*.css";
declare module "*.png" {
  const s: { src: string; width: number; height: number };
  export default s;
}
