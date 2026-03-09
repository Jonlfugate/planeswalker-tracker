import styles from './Attribution.module.css';

export default function Attribution() {
  return (
    <div className={styles.attribution}>
      Card data and images provided by <a href="https://scryfall.com/" target="_blank" rel="noreferrer">Scryfall</a>.<br />
      Magic: The Gathering, including card images and names, is property of <a href="https://company.wizards.com/" target="_blank" rel="noreferrer">Wizards of the Coast</a>.<br />
      This is an unofficial fan tool and is not affiliated with or endorsed by Wizards of the Coast.
    </div>
  );
}
