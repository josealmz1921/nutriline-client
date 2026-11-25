import { LuTrash2 } from 'react-icons/lu';
import Input from '../Input';
import Autocomplete from '../Autocomplete';
import Textarea from '../Textarea';
import MenuUnit from '../MenuUnit';
import Switch from '../Switch';
import MenuIngredients from '../MenuIngredients';
import Collapsible from '../Collapsible';
import { useMenuPreparation } from './useMenuPreparation';
import styles from './MenuPreparation.module.css';

export default function MenuPreparation({
    name,
    context
}: {
    name: string;
    context: string;
}) {
    const {
        requestRemoval,
        instructions,
        substitutions,
        options,
        loading,
        searchError,
        message,
        searchFood,
        selectFood,
        summary,
        open,
        setExpanded
    } = useMenuPreparation(name);
    return (
        <fieldset className={styles.root}>
            <legend>{context}</legend>
            <Collapsible
                title={summary}
                isOpen={open}
                onToggle={setExpanded}
                classes={{
                    container: styles.disclosure,
                    panel: styles.panel,
                    button: styles.heading,
                    buttonCollapse: styles.heading
                }}
            >
                <div className={styles.fields}>
                    <Autocomplete
                        name="name"
                        id={`${name}.name`}
                        label="Alimento o preparación"
                        maxLength={150}
                        options={options}
                        loading={loading}
                        searchError={searchError}
                        message={message}
                        onSearchChange={searchFood}
                        onSelect={selectFood}
                    />
                    <Input
                        identifier="quantity"
                        id={`${name}.quantity`}
                        label="Cantidad"
                        inputMode="decimal"
                        maxLength={12}
                    />
                    <MenuUnit id={`${name}.unit`} />
                </div>
                <MenuIngredients
                    id={`${name}-ingredients`}
                    searchable={false}
                />
                <div
                    id={`${name}-instructions`}
                    hidden={!instructions.checked}
                >
                    <Textarea
                        identifier="instructions"
                        id={`${name}.instructions`}
                        label="Preparación e indicaciones"
                        maxLength={1000}
                    />
                </div>
                <div
                    id={`${name}-substitutions`}
                    hidden={!substitutions.checked}
                >
                    <Textarea
                        identifier="substitutions"
                        id={`${name}.substitutions`}
                        label="Sustituciones indicadas"
                        placeholder="Escribe alternativa, cantidad y unidad solo si la autorizas."
                        maxLength={1000}
                    />
                </div>
                <div className={styles.switches}>
                    <Switch
                        name="instructionsEnabled"
                        id={`${name}-instructions-enabled`}
                        label="Agregar indicaciones de preparación"
                        initialValue={instructions.initialValue}
                        controls={`${name}-instructions`}
                        onValueChange={instructions.change}
                    />
                    <Switch
                        name="substitutionsEnabled"
                        id={`${name}-substitutions-enabled`}
                        label="Agregar sustituciones"
                        initialValue={substitutions.initialValue}
                        controls={`${name}-substitutions`}
                        onValueChange={substitutions.change}
                    />
                </div>
                <button
                    className={styles.action}
                    type="button"
                    onClick={requestRemoval}
                >
                    <LuTrash2 aria-hidden="true" /> Quitar del menú · {context}
                </button>
            </Collapsible>
        </fieldset>
    );
}
