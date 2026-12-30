import type { MyPicture } from '@/lib/my-picture';
import { EXPOSURES } from '@/observatory/exposure';
import { TARGETS } from '@/observatory/targets';

/** The picture on paper, as it is right now. */
export function Print({ picture }: { picture: MyPicture }) {
  const { target, report } = picture;
  const exposures = report?.exposures ?? 0;
  // The one before stays below, so the picture gets clearer and never goes dark
  const images = Object.values(picture.images).slice(-2);
  const { name } = TARGETS[target];
  return (
    <figure className="print">
      <div className="print-light">
        {images.map((image, index) => (
          <img key={image} src={image} alt={index === images.length - 1 ? `${name} after ${exposures} of ${EXPOSURES} exposures` : ''} />
        ))}
        {images.length === 0 && (
          <p>{picture.pictureId || picture.isStarting ? 'Waiting for the first light' : 'Your picture will be here'}</p>
        )}
      </div>
      <figcaption>
        <span className="flex items-baseline justify-between gap-3">
          <b>{picture.pictureId ? name : 'Nothing yet'}</b>
          <span className="text-sm tabular-nums">
            {exposures} of {EXPOSURES}
          </span>
        </span>
        <span className="mt-1.5 flex gap-1" aria-hidden="true">
          {Array.from({ length: EXPOSURES }, (_, index) => (
            <i key={index} className={index < exposures ? 'is-done' : ''} />
          ))}
        </span>
      </figcaption>
    </figure>
  );
}
