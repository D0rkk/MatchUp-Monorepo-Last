declare module 'react-native-animatable' {
  import * as React from 'react';
  import { ViewProps, TextProps, TextStyle, ViewStyle, ImageProps } from 'react-native';

 
  export interface CustomAnimatableProperties {
    animation?: string | { from: string; to: string } | undefined;
    duration?: number | undefined;
    delay?: number | undefined;
    direction?: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse' | undefined;
    easing?: string | undefined;
    iterationCount?: number | 'infinite' | undefined;
    transition?: string | string[] | undefined;
    onAnimationBegin?: () => void | undefined;
    onAnimationEnd?: () => void | undefined;
  }

  
  export class View extends React.Component<ViewProps & CustomAnimatableProperties, any> {}
  export class Text extends React.Component<TextProps & CustomAnimatableProperties, any> {}
  
 
  export class Image extends React.Component<ImageProps & CustomAnimatableProperties, any> {} 
  
  export function createAnimatableComponent<P, S>(
    Component: React.ComponentType<P>
  ): React.ComponentClass<P & CustomAnimatableProperties & S>;
  
  
}