import React from 'react';
import { Composition } from 'remotion';
import { KfcOsloAd } from './KfcOsloAd';
import { Scene1KfcQueue } from './scenes/Scene1KfcQueue';
import { SmakrDifferentPathMeme } from './components/SmakrDifferentPathMeme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KfcOsloAd"
        component={KfcOsloAd}
        durationInFrames={1872}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene1Preview"
        component={Scene1KfcQueue}
        durationInFrames={375}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="Scene1SmakrMeme"
        component={() => <Scene1KfcQueue memeVariant="smakr" />}
        durationInFrames={375}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="SmakrMemeCardQA"
        component={() => <SmakrDifferentPathMeme width={900} height={720} />}
        durationInFrames={1}
        fps={60}
        width={900}
        height={720}
      />
    </>
  );
};
