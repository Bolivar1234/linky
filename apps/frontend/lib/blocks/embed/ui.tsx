import { BlockProps } from '../ui';
import { CoreBlock } from '@/components/CoreBlock';
import { EmbedBlockConfig, embedFrameProps } from '@trylinky/blocks';

export function Embed({
  config,
  ...props
}: BlockProps & { config: EmbedBlockConfig }) {
  const frame = embedFrameProps(config);
  return (
    <CoreBlock {...props} isFrameless>
      {frame ? (
        <iframe
          {...frame}
          title={frame.title}
          className={props.isEditable ? 'pointer-events-none w-full' : 'w-full'}
        />
      ) : props.isEditable ? (
        <p>Enter an HTTPS embed URL</p>
      ) : null}
    </CoreBlock>
  );
}
