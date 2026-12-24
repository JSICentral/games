# Whose Booze?

A remake of a game JSI made on the Amiga in the 1990s. It's like snap, but with booze.

**[Play it here](https://jsicentral.github.io/games/whose-booze/)**. This is a test version, with 5 of the 10 drinks in play.

## How to play

Everyone is dealt a drink and has 3 lives. The drink at the top cycles for 3 seconds, then stops for 1 second. If it stops on yours, hit your button. A wrong or late press costs a life. If two players have the same drink, the quickest wins. The first to sink 5, or the last one standing, wins the game.

- **Online:** one player presses HOST ONLINE GAME and passes on the 4-letter code. Up to two others type it in and press JOIN.
- **One screen:** tap your own drink, or use A, Space and L.
- **Against the computer:** tap your drink, or press Space.

## The files

- `game.js`: rules, timing and screens. The settings are at the top.
- `art.js`: the ten drinks, drawn in code.
- `sound.js`: the jig and sound effects.
- `net.js`: online play.

Online games connect players' devices directly where they can, using [PeerJS](https://peerjs.com) (MIT) and its public server to find each other.

## Credits

JSI: Spen, Jam, Creavy, Ty and Clawed.

Lettering in the game is Press Start 2P, under the [SIL Open Font Licence](FONT-LICENSE.txt). The logo is based on Rubik, also under the SIL Open Font Licence.
