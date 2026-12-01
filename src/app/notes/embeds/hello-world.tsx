import { HelloWorldElementDefinition } from '@/app/notes/embeds/hello-world-element';

/** note の本文の `::hello-world` に差し込む見本の部品。記法と Web Components の差し込みの仕組みを示す */
export const HelloWorld = () => (
  <synsk-hello-world>
    <p>Hello, world</p>
    <HelloWorldElementDefinition />
  </synsk-hello-world>
);
