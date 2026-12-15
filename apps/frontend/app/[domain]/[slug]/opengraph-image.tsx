import { hslToHex } from '@/lib/theme';
import { ImageResponse } from 'next/og';
import { CSSProperties } from 'react';

export const runtime = 'edge';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default async function Image({
  params: promiseParams,
}: {
  params: Promise<{ slug: string }>;
}) {
  const params = await promiseParams;

  const { data, error } = await fetch(
    `${process.env.NEXT_PUBLIC_APP_URL}/api/pages/${params.slug}/opengraph-image`
  ).then((res) => res.json());

  if (!data || error) {
    return new Response('Page not found', { status: 404 });
  }

  const {
    theme,
    headerTitle,
    headerDescription,
    avatarSrc,
    verifiedPageTitle,
  } = data;

  // Font
  const saansHeavy = fetch(
    new URL('../../SaansHeavy.ttf', import.meta.url)
  ).then((res) => res.arrayBuffer());

  const saansRegular = fetch(
    new URL('../../SaansRegular.ttf', import.meta.url)
  ).then((res) => res.arrayBuffer());

  return new ImageResponse(
    <div
      style={{
        fontSize: 96,
        background: hslToHex({
          h: theme?.colorBgBase.h,
          s: theme?.colorBgBase.s * 100,
          l: theme?.colorBgBase.l * 100,
        }),
        color: hslToHex({
          h: theme?.colorLabelPrimary.h,
          s: theme?.colorLabelPrimary.s * 100,
          l: theme?.colorLabelPrimary.l * 100,
        }),
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          paddingLeft: 80,
          paddingRight: 80,
        }}
      >
        {avatarSrc && (
          <img
            src={avatarSrc}
            alt=""
            width={100}
            height={100}
            style={{
              borderRadius: '50%',
              marginBottom: 20,
            }}
          />
        )}
        <h1
          style={{
            fontSize: 88,
            margin: 0,
            marginBottom: 10,
          }}
        >
          {verifiedPageTitle ? (
            <>
              {verifiedPageTitle}
              <VerifiedBadge />
            </>
          ) : (
            headerTitle
          )}
        </h1>
        <span
          style={{
            fontSize: 40,
            fontFamily: 'SaansRegular',
            color: hslToHex({
              h: theme?.colorLabelSecondary.h,
              s: theme?.colorLabelSecondary.s * 100,
              l: theme?.colorLabelSecondary.l * 100,
            }),
          }}
        >
          {headerDescription}
        </span>
      </div>
      <BrandBadge
        style={{
          position: 'absolute',
          bottom: 20,
          right: 20,
        }}
      />
    </div>,
    {
      ...size,
      fonts: [
        {
          name: 'SaansHeavy',
          data: await saansHeavy,
          style: 'normal',
          weight: 800,
        },
        {
          name: 'SaansRegular',
          data: await saansRegular,
          style: 'normal',
          weight: 400,
        },
      ],
    }
  );
}

const BrandBadge = ({ style }: { style: CSSProperties }) => {
  // abtme.nyc mark: a subway-style bullet with a lowercase "a".
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: '#FF6319',
        color: '#ffffff',
        fontFamily: 'SaansHeavy',
        fontSize: 44,
        lineHeight: 1,
        ...style,
      }}
    >
      a
    </div>
  );
};

const VerifiedBadge = () => {
  return (
    <svg
      viewBox="0 0 22 22"
      width={56}
      height={56}
      style={{ marginLeft: 20, marginTop: 24 }}
    >
      <g>
        <path
          fill="#32a2ed"
          d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
        />
      </g>
    </svg>
  );
};
