'use client'

import Image from 'next/image'

type IconProps = {
  name: string
  /** Accessible label. Omit for purely decorative icons (the surrounding
   *  control already carries the text) so the image renders `alt=""`. */
  label?: string
  size?: number
  className?: string
}

export default function Icon({ name, label, size = 32, className }: IconProps) {
  return (
    <Image
      src={`/icons/${name}.svg`}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size, minWidth: size, display: 'block' }}
    />
  )
}
