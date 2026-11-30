// Logotype : le dernier R est retourné, comme dans un miroir.
export default function Logo({ className = '', reg = true }) {
  return (
    <span className={`inline-flex items-baseline font-black tracking-[-0.045em] uppercase ${className}`}>
      MIROI<span className="inline-block -scale-x-100">R</span>
      {reg && <sup className="ml-[0.08em] text-[0.42em] font-bold tracking-normal">®</sup>}
    </span>
  )
}
