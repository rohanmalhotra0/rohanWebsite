import { Box, Monitor, RotateCcw, Trees, X, ZoomIn, ZoomOut } from 'lucide-react';

const rooms = [
  ['park', 'Park', Trees],
  ['office', 'Office', Monitor],
  ['lab', 'Lab', Box],
];

export default function LabHeader({ lab, status }) {
  const { selected, room, zoom } = lab;
  const loading = selected !== room && !lab.failed;
  const Zoom = zoom ? ZoomOut : ZoomIn;
  const action = zoom ? 'Show whole room' : 'Zoom in on Spot';
  return (
    <div className="lab-header">
      <div className="lab-title">
        <h2>
          Spot <span>at IBM</span>
        </h2>
        <p className="lab-state" role="status">
          {lab.failed
            ? 'Room unavailable. Try another.'
            : loading
              ? 'Loading room…'
              : status === 'idle'
                ? 'Drag to orbit · Tap to throw'
                : status[0].toUpperCase() + status.slice(1)}
        </p>
      </div>
      <div role="group" aria-label="Environment" className="lab-rooms" aria-busy={loading}>
        {rooms.map(([id, label, icon]) => {
          const Icon = icon;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={(lab.failed ? room : selected) === id}
              onClick={() => lab.select(id)}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
      <div className="lab-tools">
        {room !== 'lab' && !lab.step && (
          <button
            type="button"
            onClick={lab.toggleZoom}
            title={action}
            aria-label={action}
            disabled={loading}
          >
            <Zoom size={19} aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={lab.reset} title="Reset view" aria-label="Reset view">
          <RotateCcw size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          ref={lab.exit}
          onClick={lab.close}
          aria-label="Close 3D view"
          title="Close 3D view"
        >
          <X size={21} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
