import { RallyImage } from './CloudFiles'

export default function Art({
  art,
  image,
  alt = '',
  eager = false,
}: {
  art: string
  image?: string
  alt?: string
  eager?: boolean
}) {
  const src =
    image || (['cosmos', 'build', 'court', 'sonic'].includes(art) ? '/' + art + '.webp' : '')
  if (src)
    return (
      <RallyImage
        className={'art print ' + art + (image ? ' custom' : '')}
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
      />
    )
  return (
    <svg
      className={'art print ' + art}
      viewBox="0 0 900 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect
        width="900"
        height="400"
        fill={{ ink: '#b7b1cd', light: '#a6bdca', orbit: '#98aeca' }[art] || '#98aeca'}
      />
      <g fill="none" stroke="#182233" transform="translate(495 210)">
        {Array.from({ length: art === 'ink' ? 40 : 24 }, (_, i) =>
          art === 'ink' ? (
            <path
              key={i}
              transform={'translate(' + (i * 25 - 580) + ' 0)'}
              strokeWidth={12}
              d="M0 -230q180 120 0 230T0 230"
            />
          ) : art === 'light' ? (
            <path
              key={i}
              transform={'rotate(' + i * 15 + ')'}
              strokeWidth="3"
              fill="#39475b"
              d="M 60 -70 L 130 -215 185 -195 80 -48Z"
            />
          ) : (
            <ellipse
              key={i}
              rx="279"
              ry={48 + i * 3}
              transform={'rotate(' + i * 8 + ')'}
              strokeWidth="2"
            />
          ),
        )}
      </g>
    </svg>
  )
}
