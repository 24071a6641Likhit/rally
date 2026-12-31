import { memo, useId } from 'react'

// A small library of scalable, original event covers. Coordinates stay deterministic on re-render.
function sequence(n: number) {
  let state = 8743
  return Array.from({ length: n }, () => (state = (state * 16807) % 2147483647) / 2147483647)
}
const points = sequence(1800)
const list = (n: number) => Array.from({ length: n }, (_, i) => i)
function Stars() {
  return (
    <>
      {list(300).map((i) => (
        <circle
          key={i}
          cx={points[i] * 1200}
          cy={points[300 + i] * 272}
          r={0.25 + points[600 + i] ** 4 * 1.45}
          opacity={0.35 + points[800 + i] * 0.65}
          fill="#fff2c9"
        />
      ))}
      {[
        [584, 126, 8],
        [1042, 98, 9],
        [706, 37, 6],
        [1112, 172, 6],
        [820, 176, 5],
        [376, 62, 5],
        [1124, 30, 5],
        [637, 186, 4],
        [476, 106, 5],
        [795, 103, 5],
      ].map(([x, y, k]) => (
        <path
          key={x}
          transform={`translate(${x},${y}) scale(${k / 10})`}
          d="M0-13 Q1 0 10 0Q1 1 0 13Q-1 1-10 0Q-1 0 0-13"
          fill="#fffdd2"
        />
      ))}
    </>
  )
}
function Ridge({
  y,
  amp,
  fill,
  trees = 0,
}: {
  y: number
  amp: number
  fill: string
  trees?: number
}) {
  const height = (x: number) =>
    y +
    amp * (Math.sin(x * 0.021 + y) + 0.45 * Math.cos(x * 0.05) + Math.sin(x * 0.012)) +
    points[(x + Math.round(y)) % 1800] * 6
  return (
    <g fill={fill}>
      <polygon
        points={
          list(301)
            .map((i) => [i * 4, height(i * 4)].join(','))
            .join(' ') + ' 1200,360 0,360'
        }
      />
      {trees > 0 &&
        list(240).map((i) => (
          <path
            key={i}
            transform={`translate(${i * 5},${height(i * 5) + 10}) scale(${0.25 + points[1200 + i] ** 3 * trees})`}
            d="M0 -31L-4 -18L-2 -19L-6 -9L-3 -11L-8 -2L-2 -3L-2 9H2V-3L8 -2L3 -11L6 -9L2 -19L4 -18Z"
          />
        ))}
    </g>
  )
}
function Sky({ id }: { id: string }) {
  const url = (s: string) => 'url(#' + id + s + ')'
  return (
    <>
      <defs>
        <radialGradient
          id={id + 'sky'}
          cx="73%"
          cy="96%"
          r="86%"
          gradientTransform="translate(0 -1.35) scale(1 2.4)"
        >
          <stop stopColor="#ffc49c" />
          <stop offset=".15" stopColor="#f59095" />
          <stop offset=".31" stopColor="#7764d2" />
          <stop offset=".48" stopColor="#39338d" />
          <stop offset=".72" stopColor="#18174d" />
          <stop offset="1" stopColor="#111037" />
        </radialGradient>
        <linearGradient id={id + 'planet'} x1="0" x2=".7" y2="1">
          <stop stopColor="#fffbd8" />
          <stop offset=".32" stopColor="#ffeaaa" />
          <stop offset=".63" stopColor="#ffb175" />
          <stop offset="1" stopColor="#f06476" />
        </linearGradient>
        <linearGradient id={id + 'fade'}>
          <stop stopColor="#14133f" />
          <stop offset=".29" stopColor="#14133f" stopOpacity=".62" />
          <stop offset=".53" stopColor="#16134c" stopOpacity="0" />
        </linearGradient>
        <clipPath id={id + 'disc'}>
          <circle r="92" />
        </clipPath>
        <linearGradient id={id + 'tail'}>
          <stop stopColor="white" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1200" height="360" fill={url('sky')} />
      <Stars />
      <g fill="none" stroke="#fff" opacity=".38" strokeWidth=".8">
        <path d="M480 122L521 132L556 94L512 68Z M556 94L607 83L633 51L678 58" />
        <path d="M1037 149L1090 164L1131 119L1164 130L1181 82" />
      </g>
      {[
        [480, 122],
        [521, 132],
        [556, 94],
        [512, 68],
        [607, 83],
        [633, 51],
        [678, 58],
        [1037, 149],
        [1090, 164],
        [1131, 119],
        [1164, 130],
        [1181, 82],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="2.1" fill="#ffeed4" />
      ))}
      {[
        [641, 148, 1.5],
        [1008, 64, 1],
        [1103, 84, 0.65],
        [422, 186, 0.6],
        [634, 185, 0.7],
        [774, 33, 0.55],
      ].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x},${y}) rotate(-28) scale(${s})`}>
          <path d="M0 0L126 -1L126 0L0 1Z" fill={url('tail')} />
          <circle r="1.5" fill="#fff" />
        </g>
      ))}
      <g transform="translate(865 129) rotate(-22)">
        <circle r="102" fill="#ffbd79" opacity=".06" />
        <circle r="122" fill="#ffbd79" opacity=".05" />
        {[188, 181, 176, 160, 143].map((r, i) => (
          <ellipse
            key={i}
            rx={r}
            ry={r * 0.14}
            fill="none"
            stroke="#ffdaaf"
            opacity={i === 3 ? 0.9 : 0.62}
            strokeWidth={[1, 1, 4, 16, 3][i]}
          />
        ))}
        <circle r="92" fill={url('planet')} />
        <g clipPath={url('disc')} fill="none" stroke="#ffe6ad">
          {list(23).map((i) => (
            <path
              key={i}
              d={`M-109 ${i * 9 - 104}q108 45 222 -4`}
              stroke={i % 2 ? '#ff815d' : '#fff'}
              opacity={0.09 + points[i] * 0.2}
              strokeWidth={points[i] * 10}
            />
          ))}
        </g>
        {[188, 181, 176, 160, 143].map((r, i) => (
          <path
            key={i}
            d={`M${-r} 0a${r} ${r * 0.14} 0 0 0 ${r * 2} 0`}
            fill="none"
            stroke="#fff3cb"
            opacity={i === 3 ? 1 : 0.8}
            strokeWidth={[1, 1, 4, 16, 3][i]}
          />
        ))}
      </g>
      <path
        fill="#9461b2"
        d="M0 224L302 194L533 201L606 183L733 248L806 208L837 229L922 195L967 213L1063 166L1117 204L1200 183V348H0Z"
      />
      <Ridge y={233} amp={15} fill="#594096" />
      <Ridge y={265} amp={17} fill="#2f296c" trees={0.45} />
      <Ridge y={295} amp={19} fill="#161443" trees={0.85} />
      <path
        d="M0 298L431 277L558 298L782 341L830 306L890 297L924 281L1002 283L1062 300L1145 269L1200 235V360H0Z"
        fill="#090b29"
      />
      {list(32).map((i) => (
        <path
          key={i}
          transform={`translate(${1072 + i * 5} ${307 - i * 2}) scale(${0.9 + points[300 + i] * 2})`}
          d="M0 -31L-4 -18L-2 -19L-6 -9L-3 -11L-8 -2L-2 -3L-2 9H2V-3L8 -2L3 -11L6 -9L2 -19L4 -18Z"
          fill="#090b29"
        />
      ))}
      <g transform="translate(930 239)" fill="#090b29" stroke="#090b29">
        <g strokeWidth="3.5">
          <path d="M-22 47L1 -2L15 47M0 0V46" />
          <path d="M0 0V-10" />
        </g>
        <g transform="rotate(23) translate(-5 -9)">
          <path d="M-31 -7H14V6H-31Z M16 -4H22V4H16Z M22 -2H30V2H22Z M-34 -9H-30V8H-34Z" />
          <path d="M-11 -7V-12H4V-9H-6V-7Z" />
        </g>
        <circle cx="35" cy="-2" r="6.3" />
        <path d="M30 4Q37 0 41 6L47 25L42 28L44 46H38L34 29L30 47H24L29 26Q25 19 30 4M31 5L24 14L14 5L11 8L23 20L34 13Z" />
      </g>
      <rect width="1200" height="360" fill={url('fade')} />
    </>
  )
}
const palettes: Record<string, string> = {
  sonic: '#ff9cc1',
  build: '#bef878',
  court: '#ff753e',
  light: '#f6c84c',
  ink: '#ac92fc',
  orbit: '#71d1f5',
}
function Poster({ art }: { art: string }) {
  const bg = palettes[art] || '#9ca9ff',
    fg = '#15151c'
  return (
    <>
      <rect width="400" height="186" fill={bg} />
      {art === 'sonic' ? (
        <>
          <g transform="rotate(-13 194 94)">
            {list(22).map((i) => (
              <path
                key={i}
                stroke={i % 2 ? '#fd578b' : '#fc85b2'}
                strokeWidth="4"
                fill="none"
                d={`M-50 ${i * 12 - 70} Q54 ${i * 12 - 136} 156 ${i * 12 - 23}T450 ${i * 12 - 30}`}
              />
            ))}
            <circle cx="308" cy="124" r="116" fill={fg} />
            {list(19).map((i) => (
              <circle
                key={i}
                cx="308"
                cy="124"
                r={47 + i * 3.5}
                fill="none"
                stroke="#ffafd9"
                opacity={i % 4 ? 0.4 : 0.9}
                strokeWidth=".75"
              />
            ))}
            <circle cx="308" cy="124" r="39" fill="#fff1c7" />
            <circle cx="308" cy="124" r="6" fill={fg} />
          </g>
          <g
            transform="translate(18 91) rotate(-9)"
            fontFamily="Arial Black,Arial,sans-serif"
            fontWeight="1000"
            style={{ letterSpacing: -4 }}
            strokeLinejoin="round"
          >
            {[8, 0].map((y) => (
              <g
                key={y}
                transform={`translate(0 ${y})`}
                stroke={fg}
                strokeWidth={y ? 10 : 7}
                paintOrder="stroke"
                fill={y ? fg : '#fff8df'}
              >
                <text fontSize="64">SONIC</text>
                <text y="54" fontSize="60">
                  BLOOM
                </text>
              </g>
            ))}
          </g>
          <path
            d="M234 3Q234 37 202 38Q234 40 234 73Q237 40 266 38Q236 38 234 3"
            fill="#fff8df"
            stroke="#131324"
            strokeWidth="2.4"
          />
        </>
      ) : art === 'build' ? (
        <>
          <g stroke="#27461e" strokeWidth=".5" opacity=".36">
            {list(21).map((i) => (
              <path key={i} d={`M${i * 20} 0v186M0 ${i * 20}h400`} />
            ))}
          </g>
          <g transform="translate(301 96) rotate(26)" stroke={fg} fill={bg} strokeWidth="1.65">
            {list(25).map((i) => (
              <ellipse key={i} ry={68} rx={28} transform={`rotate(${i * 6}) translate(43 0)`} />
            ))}
          </g>
          <g
            transform="translate(19 81) skewX(-9)"
            fill={fg}
            stroke={fg}
            strokeWidth={2.5}
            fontFamily="Arial,sans-serif"
            fontWeight="1000"
            fontSize="62"
            style={{ letterSpacing: -4 }}
          >
            <text>BUILD</text>
            <text y="58" fontSize="59">
              SPRINT
            </text>
          </g>
          <path d="M18 156h103M128 156h38M170 156h8" stroke={fg} strokeWidth="4" />
        </>
      ) : art === 'court' ? (
        <>
          <path d="M0 0H400V16L0 140Z M0 179L400 75V104L0 197" fill="#ff975a" />
          <g transform="translate(302 109) rotate(-34)" stroke={fg} strokeWidth="7" fill="none">
            <circle r="101" fill="#ff693a" />
            <path d="M-101 0H101M0-101V101M-60-80Q27 0-60 80M60-80Q-27 0 60 80" />
          </g>
          <g
            transform="rotate(-8 0 50) skewX(-12)"
            fontFamily="Impact,Arial Black,sans-serif"
            fontWeight="1000"
            fontSize="77"
            style={{ letterSpacing: -2 }}
          >
            {[7, 0].map((y) => (
              <g
                key={y}
                fill={y ? fg : '#fff3cf'}
                transform={`translate(16 ${y + 96}) scale(.86 1)`}
              >
                <text>FULL</text>
                <text y="65">COURT</text>
              </g>
            ))}
          </g>
        </>
      ) : (
        <>
          <g
            transform={art === 'ink' ? 'translate(205 100)' : 'translate(212 96)'}
            stroke="#171528"
            fill="none"
            strokeWidth="2.5"
          >
            {list(30).map((i) =>
              art === 'light' ? (
                <path key={i} d={`M-300 ${i * 9}Q-30 ${i * 9 - 210} 260 ${i * 9 - 50}`} />
              ) : art === 'orbit' ? (
                <ellipse key={i} rx="187" ry="53" transform={`rotate(${i * 3})`} />
              ) : (
                <rect
                  key={i}
                  x="-105"
                  y="-105"
                  width="210"
                  height="210"
                  rx={i * 2}
                  transform={`rotate(${i * 4})`}
                />
              ),
            )}
            <circle
              r="56"
              fill={art === 'light' ? '#ff5a32' : art === 'orbit' ? '#fff4ce' : '#ff94bb'}
            />
          </g>
        </>
      )}
    </>
  )
}
function Art({ art }: { art: string }) {
  const id = 'a' + useId().replace(/[^\w]/g, '')
  return (
    <svg
      className="art"
      aria-hidden="true"
      viewBox={art === 'cosmos' ? '0 0 1200 330' : '0 0 400 186'}
      preserveAspectRatio="xMidYMid slice"
    >
      {art === 'cosmos' ? <Sky id={id} /> : <Poster art={art} />}
    </svg>
  )
}
export default memo(Art)
