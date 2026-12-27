import classNames from 'classnames';
import { ReactNode } from 'react';
import FieldError from '../../components/custom-order/FieldError.component';

export type Choice<T extends string> = {
    value: T;
    label: string;
    description?: string;
    visual?: ReactNode;
};

export type ChoiceGroupProps<T extends string> = {
    name: string;
    legend: string;
    choices: Choice<T>[];
    value: T | null | undefined;
    errorKey?: string;
    className?: string;
    onChange: (value: T) => void;
};

const ChoiceGroup = <T extends string>({
    name,
    legend,
    choices,
    value,
    errorKey,
    className,
    onChange,
}: ChoiceGroupProps<T>) => (
    <fieldset
        role="radiogroup"
        className={classNames('choices', className, {
            'choices--invalid': errorKey,
        })}
        data-field={name}
    >
        <legend>{legend}</legend>
        <div className="choices__grid">
            {choices.map((choice) => (
                <label key={choice.value} className="choices__item">
                    <input
                        type="radio"
                        name={name}
                        value={choice.value}
                        checked={value === choice.value}
                        onChange={() => onChange(choice.value)}
                    />
                    <span className="choices__card">
                        {choice.visual}
                        <span className="choices__label">{choice.label}</span>
                        {choice.description && (
                            <span className="choices__description">
                                {choice.description}
                            </span>
                        )}
                    </span>
                </label>
            ))}
        </div>
        <FieldError messageKey={errorKey} />
    </fieldset>
);

export default ChoiceGroup;
