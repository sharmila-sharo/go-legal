export default function VideoCall({ roomUrl }: { roomUrl: string }) {
  return (
    <div className="w-full h-[600px]">
      <iframe src={roomUrl} allow="camera; microphone; fullscreen; speaker; display-capture" className="w-full h-full" />
    </div>
  )
}
