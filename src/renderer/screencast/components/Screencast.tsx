import { observer } from 'mobx-react-lite'
import store from '../store'
import { useEffect, useRef, useState } from 'react'
import Style from './Screencast.module.scss'
import endWith from 'licia/endWith'
import { LoadingBar } from 'share/renderer/components/loading'
import { installPackages } from '../../lib/util'
import { t } from 'common/util'
import log from 'share/common/log'

const logger = log('Screencast')

export default observer(function Screencast() {
  const { device, scrcpyClient } = store
  const screenContainerRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showTip, setShowTip] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    preload.setTitle(device.name)

    const onError = (e: unknown) => {
      logger.error('scrcpy video error', e)
      setIsLoading(false)
      setErrorMsg(e instanceof Error ? e.message : String(e))
    }
    scrcpyClient.on('error', onError)

    async function start() {
      const video = await scrcpyClient.getVideo()
      screenContainerRef.current!.appendChild(video.element)
      video.stream.pipeTo(video.decoder.writable).catch(onError)
      setIsLoading(false)
      setShowTip(true)
      setTimeout(() => setShowTip(false), 5000)
    }
    start().catch(onError)

    return () => {
      scrcpyClient.off('error', onError)
      scrcpyClient.destroy()
    }
  }, [])

  async function onDrop(e: React.DragEvent) {
    e.preventDefault()

    const files = e.dataTransfer.files
    const apkPaths: string[] = []
    for (let i = 0, len = files.length; i < len; i++) {
      const path = preload.getPathForFile(files[i])
      if (!endWith(path, '.apk')) {
        continue
      }
      apkPaths.push(path)
    }
    await installPackages(device.id, apkPaths)
  }

  return (
    <div
      ref={screenContainerRef}
      className={Style.container}
      onDrop={onDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      {isLoading && <LoadingBar />}
      {errorMsg && <div className={Style.error}>{errorMsg}</div>}
      {showTip && (
        <div className={Style.tip}>{t('keyboardControlTip')}</div>
      )}
    </div>
  )
})
