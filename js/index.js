const ana = document.querySelector('.ana');
const pine = document.querySelector('.pine');

const jump = () => {
    ana.classList.add('jump');

    setTimeout(() => {

        ana.classList.remove('jump');

    }, 500);
}

const loop = setInterval(() => {

    const pinePosition = pine.offsetLeft;
    const anaPosition = +window.getComputedStyle(ana).bottom.replace('px', '');

    if  (pinePosition <= 100 && pinePosition > 0 && anaPosition < 100) {

        pine.style.animation = 'none';
        pine.style.left = `${pinePosition}px`;

        ana.style.animation = 'none';
        ana.style.bottom = `${anaPosition}px`;

        ana.src = './imagens/over.PNG';
        ana.style.width = '150px'
        ana.style.marginLeft = '10px'

        clearInterval(loop);
    }

}, 19);

document.addEventListener('keydown', jump);
document.addEventListener('pointerdown', jump);