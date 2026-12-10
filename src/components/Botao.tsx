import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  marcado?: boolean
  grande?: boolean
}

export function Botao({ marcado = false, grande = false, className = '', ...resto }: Props) {
  const classes = ['botao', marcado && 'marcado', grande && 'grande', className]
    .filter(Boolean)
    .join(' ')
  return <button type="button" className={classes} aria-pressed={marcado} {...resto} />
}
